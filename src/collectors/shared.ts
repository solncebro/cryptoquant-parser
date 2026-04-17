import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { CryptoQuantError } from '@solncebro/cryptoquant-sdk';
import type { TimeFieldData, WindowEnum } from '@solncebro/cryptoquant-sdk';
import { sql } from 'drizzle-orm';
import { database } from '../database/connection';
import { cryptoquantPlanConfig } from '../configs/cryptoquant-plan.config';
import { windowList, getWindowMilliseconds } from '../configs/window.config';
import { reportAppEvent, reportAppError } from '../utils/report.utils';
import type {
  PaginationParams,
  CollectorResult,
  TimeBounds,
  ErrorResponseLike,
  CreateCollectorArgs,
  FetchPagesBackwardArgs,
  FetchPagesForwardArgs,
} from './shared.types';

dayjs.extend(utc);

const DELAY_MILLISECONDS = 500;
const DEFAULT_PAGE_LIMIT = 10000;
const MAX_RETRY_ATTEMPT_COUNT = 3;
const RATE_LIMIT_RETRY_MULTIPLIER = 3;

function sleep(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function parseTimeField(item: TimeFieldData): number {
  if (item.datetime) {
    return dayjs.utc(item.datetime).valueOf();
  }

  if (item.date) {
    return dayjs.utc(item.date).valueOf();
  }

  throw new Error('Data item has neither date nor datetime field');
}

function getTimeBounds(itemList: TimeFieldData[]): TimeBounds {
  let earliest = Infinity;
  let latest = -Infinity;

  for (const item of itemList) {
    const timestamp = parseTimeField(item);

    if (timestamp < earliest) earliest = timestamp;

    if (timestamp > latest) latest = timestamp;
  }

  return { earliest, latest };
}

function isRetryableError(error: unknown): boolean {
  if (error instanceof CryptoQuantError) {
    return error.code === 429 || (error.code >= 500 && error.code < 600);
  }

  if (error && typeof error === 'object' && 'response' in error) {
    const status = (error as ErrorResponseLike).response?.status;

    if (status) {
      return status === 429 || (status >= 500 && status < 600);
    }
  }

  return false;
}

function isRateLimitError(error: unknown): boolean {
  if (error instanceof CryptoQuantError) {
    return error.code === 429;
  }

  if (error && typeof error === 'object' && 'response' in error) {
    return (error as ErrorResponseLike).response?.status === 429;
  }

  return false;
}

async function fetchWithRetry<T>(
  fetchFunction: () => Promise<T>,
  baseDelayMilliseconds: number,
  contextLabel: string,
): Promise<T> {
  for (let attempt = 1; attempt <= MAX_RETRY_ATTEMPT_COUNT; attempt++) {
    try {
      return await fetchFunction();
    } catch (error) {
      if (attempt === MAX_RETRY_ATTEMPT_COUNT || !isRetryableError(error)) {
        throw error;
      }

      const multiplier = isRateLimitError(error) ? RATE_LIMIT_RETRY_MULTIPLIER : 1;
      const delay = baseDelayMilliseconds * multiplier * Math.pow(2, attempt - 1);
      const jitter = delay * Math.random() * 0.25;
      const totalDelay = Math.ceil(delay + jitter);

      const code =
        error instanceof CryptoQuantError
          ? error.code
          : String((error as ErrorResponseLike).response?.status ?? 'unknown');

      reportAppEvent(
        `${contextLabel}: Retry ${attempt}/${MAX_RETRY_ATTEMPT_COUNT} after error ${code}, waiting ${totalDelay}ms`,
      );

      await sleep(totalDelay);
    }
  }

  throw new Error('fetchWithRetry: unreachable');
}

function formatTimestampForApi(timestamp: number, window: WindowEnum): string {
  const isoString = dayjs.utc(timestamp).toISOString();

  if (window === 'day') {
    return isoString.slice(0, 10).replaceAll('-', '');
  }

  return isoString.slice(0, 19).replaceAll('-', '').replaceAll(':', '');
}

function addWindowStep(timestamp: number, window: WindowEnum): number {
  return timestamp + getWindowMilliseconds(window);
}

function handlePageError(
  error: unknown,
  contextLabel: string,
  pagination?: PaginationParams,
): void {
  const paginationInfo = pagination
    ? ` [${pagination.from ? `from=${pagination.from}` : ''}${pagination.from && pagination.to ? ', ' : ''}${pagination.to ? `to=${pagination.to}` : ''}]`
    : '';

  if (error instanceof CryptoQuantError) {
    const requestInfo = error.requestUrl ? `\n  Request: GET ${error.requestUrl}` : '';

    reportAppError(
      `${contextLabel}: API returned ${error.code}: ${error.message}${paginationInfo}${requestInfo}`,
    );

    return;
  }

  reportAppError(`${contextLabel}: Unexpected error during pagination${paginationInfo}`, error);
}

async function fetchPagesBackward<T extends TimeFieldData>(
  args: FetchPagesBackwardArgs<T>,
): Promise<number> {
  const { batchDelayMilliseconds } = cryptoquantPlanConfig;
  let to = formatTimestampForApi(Date.now(), args.window);
  let totalCount = 0;

  while (true) {
    let itemList: T[];

    try {
      itemList = await fetchWithRetry(
        () => args.fetchPage({ to, limit: DEFAULT_PAGE_LIMIT }),
        batchDelayMilliseconds,
        args.contextLabel,
      );
    } catch (error) {
      handlePageError(error, args.contextLabel, { to, limit: DEFAULT_PAGE_LIMIT });

      break;
    }

    if (itemList.length === 0) {
      break;
    }

    try {
      await args.onPage(itemList);
      totalCount += itemList.length;
    } catch (error) {
      reportAppError(`${args.contextLabel}: Error in onPage callback`, error);

      break;
    }

    reportAppEvent(`${args.contextLabel}: Fetched ${itemList.length} records (total: ${totalCount})`);

    if (itemList.length < DEFAULT_PAGE_LIMIT) {
      break;
    }

    to = formatTimestampForApi(getTimeBounds(itemList).earliest, args.window);

    await sleep(batchDelayMilliseconds);
  }

  return totalCount;
}

async function fetchPagesForward<T extends TimeFieldData>(
  args: FetchPagesForwardArgs<T>,
): Promise<number> {
  const { batchDelayMilliseconds } = cryptoquantPlanConfig;
  let from = formatTimestampForApi(addWindowStep(args.maxTime, args.window), args.window);
  let totalCount = 0;

  while (true) {
    let itemList: T[];

    try {
      itemList = await fetchWithRetry(
        () => args.fetchPage({ from, limit: DEFAULT_PAGE_LIMIT }),
        batchDelayMilliseconds,
        args.contextLabel,
      );
    } catch (error) {
      handlePageError(error, args.contextLabel, { from, limit: DEFAULT_PAGE_LIMIT });

      break;
    }

    if (itemList.length === 0) {
      break;
    }

    try {
      await args.onPage(itemList);
      totalCount += itemList.length;
    } catch (error) {
      reportAppError(`${args.contextLabel}: Error in onPage callback`, error);

      break;
    }

    reportAppEvent(`${args.contextLabel}: Fetched ${itemList.length} records (total: ${totalCount})`);

    if (itemList.length < DEFAULT_PAGE_LIMIT) {
      break;
    }

    from = formatTimestampForApi(addWindowStep(getTimeBounds(itemList).latest, args.window), args.window);

    await sleep(batchDelayMilliseconds);
  }

  return totalCount;
}

function createCollector<TItem extends TimeFieldData>(
  args: CreateCollectorArgs<TItem>,
): () => Promise<CollectorResult> {
  return async function (): Promise<CollectorResult> {
    reportAppEvent(`[${args.tag}] Collecting ${args.tag} history...`);
    let totalRecordCount = 0;
    const recordCountByWindow: Record<string, number> = {};
    const errorList: string[] = [];

    for (const window of windowList) {
      try {
        const [maxTimeRow] = await database
          .select({ maxTime: sql<number>`max(${args.table.time})` })
          .from(args.table)
          .where(sql`${args.table.window} = ${window}`);

        const contextLabel = `[${args.tag}] (${window})`;

        const fetchPage = (pagination: PaginationParams) =>
          args.fetchPage({ window, ...pagination });

        const onPage = async (itemList: TItem[]) => {
          await args.insertPage(itemList, { window });
        };

        let windowRecordCount: number;

        if (maxTimeRow?.maxTime) {
          windowRecordCount = await fetchPagesForward({
            fetchPage,
            onPage,
            maxTime: maxTimeRow.maxTime,
            window,
            contextLabel,
          });
        } else {
          windowRecordCount = await fetchPagesBackward({
            fetchPage,
            onPage,
            window,
            contextLabel,
          });
        }

        totalRecordCount += windowRecordCount;
        recordCountByWindow[window] = windowRecordCount;

        reportAppEvent(
          `[${args.tag}] Window ${window} done: ${windowRecordCount} records`,
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const fullMessage = `${args.tag} (${window}): ${message}`;

        errorList.push(fullMessage);
        reportAppError(`[${args.tag}] Error collecting (${window})`, error);
      }

      await sleep(DELAY_MILLISECONDS);
    }

    reportAppEvent(`[${args.tag}] Collection complete: ${totalRecordCount} records`);

    return { recordCount: totalRecordCount, recordCountByWindow, errorList };
  };
}

export { createCollector, parseTimeField };
