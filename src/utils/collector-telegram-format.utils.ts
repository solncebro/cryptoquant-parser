import type { ParserStartTelegramMessageArgs } from '../types/collector-telegram-format.types';
import type { CollectorStats, ParserStats } from '../types/parser-stats.types';

const MAX_TELEGRAM_ERROR_LINES = 20;

function formatDurationMs(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }

  return `${seconds}s`;
}

function formatParserStartTelegramMessage(args: ParserStartTelegramMessageArgs): string {
  return [
    '🚀 CryptoQuant parser started',
    '',
    `📡 Metrics: ${args.metricList.join(' · ')}`,
    `📅 Windows: ${args.windowList.join(' · ')}`,
  ].join('\n');
}

const WINDOW_DISPLAY_ORDER_LIST = ['day', 'hour'];

function formatCollectorSection(
  icon: string,
  label: string,
  collectorStats: CollectorStats,
): string[] {
  const lineList = [`${icon} ${label}: ${collectorStats.total} records`];

  const sortedWindowList = Object.keys(collectorStats.byWindow).sort(
    (a, b) => WINDOW_DISPLAY_ORDER_LIST.indexOf(a) - WINDOW_DISPLAY_ORDER_LIST.indexOf(b),
  );

  for (const window of sortedWindowList) {
    lineList.push(`  📦 ${window}: ${collectorStats.byWindow[window]} records`);
  }

  return lineList;
}

function formatParserFullReportTelegramMessage(stats: ParserStats): string {
  const durationMs = Date.now() - stats.startedAt;
  const lineList = [
    '📊 CryptoQuant — Full Report',
    '',
    `⏱ Duration: ${formatDurationMs(durationMs)}`,
    '',
    ...formatCollectorSection('📈', 'MVRV', stats.mvrv),
    '',
    ...formatCollectorSection('📈', 'SSR', stats.stablecoinSupplyRatio),
    '',
    ...formatCollectorSection('📈', 'SOPR', stats.sopr),
    '',
    ...formatCollectorSection('📈', 'SOPR Ratio', stats.soprRatio),
    '',
    ...formatCollectorSection('📈', 'Realized Price', stats.realizedPrice),
    '',
    ...formatCollectorSection('📈', 'UTXO RP Age Dist', stats.utxoRealizedPriceAgeDistribution),
    '',
    `❗️ Errors: ${stats.errorList.length}`,
  ];

  if (stats.errorList.length > 0) {
    const visibleErrorList = stats.errorList.slice(0, MAX_TELEGRAM_ERROR_LINES);

    for (const errorMessage of visibleErrorList) {
      lineList.push(`  • ${errorMessage}`);
    }

    if (stats.errorList.length > MAX_TELEGRAM_ERROR_LINES) {
      const remainingCount = stats.errorList.length - MAX_TELEGRAM_ERROR_LINES;

      lineList.push(`... and ${remainingCount} more`);
    }
  }

  return lineList.join('\n');
}

export { formatParserStartTelegramMessage, formatParserFullReportTelegramMessage };
