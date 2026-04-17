import type { WindowEnum, TimeFieldData } from '@solncebro/cryptoquant-sdk';
import type {
  mvrvHistory,
  stablecoinSupplyRatioHistory,
  soprHistory,
  soprRatioHistory,
  realizedPriceHistory,
  utxoRealizedPriceAgeDistributionHistory,
} from '../database/schema';

interface PaginationParams {
  from?: string;
  to?: string;
  limit: number;
}

interface CollectorResult {
  recordCount: number;
  recordCountByWindow: Record<string, number>;
  errorList: string[];
}

type HistoryTable =
  | typeof mvrvHistory
  | typeof stablecoinSupplyRatioHistory
  | typeof soprHistory
  | typeof soprRatioHistory
  | typeof realizedPriceHistory
  | typeof utxoRealizedPriceAgeDistributionHistory;

interface TimeBounds {
  earliest: number;
  latest: number;
}

interface ErrorResponseLike {
  response?: { status?: number };
}

interface WindowContext {
  window: WindowEnum;
}

interface CreateCollectorArgs<TItem extends TimeFieldData> {
  tag: string;
  table: HistoryTable;
  fetchPage: (pagination: WindowContext & PaginationParams) => Promise<TItem[]>;
  insertPage: (itemList: TItem[], context: WindowContext) => Promise<void>;
}

interface FetchPagesBackwardArgs<T extends TimeFieldData> {
  fetchPage: (pagination: PaginationParams) => Promise<T[]>;
  onPage: (itemList: T[]) => Promise<void>;
  window: WindowEnum;
  contextLabel: string;
}

interface FetchPagesForwardArgs<T extends TimeFieldData> {
  fetchPage: (pagination: PaginationParams) => Promise<T[]>;
  onPage: (itemList: T[]) => Promise<void>;
  maxTime: number;
  window: WindowEnum;
  contextLabel: string;
}

export type {
  PaginationParams,
  CollectorResult,
  TimeBounds,
  ErrorResponseLike,
  CreateCollectorArgs,
  FetchPagesBackwardArgs,
  FetchPagesForwardArgs,
};
