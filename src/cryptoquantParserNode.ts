import { queryClient } from './database/connection';
import { collectMvrv } from './collectors/collect-mvrv';
import { collectStablecoinSupplyRatio } from './collectors/collect-stablecoin-supply-ratio';
import { collectSopr } from './collectors/collect-sopr';
import { collectSoprRatio } from './collectors/collect-sopr-ratio';
import { collectRealizedPrice } from './collectors/collect-realized-price';
import { collectUtxoRealizedPriceAgeDistribution } from './collectors/collect-utxo-realized-price-age-distribution';
import { reportAppEvent, reportAppError } from './utils/report.utils';
import { flushAndClosePinoLogger } from './configs/pino.config';
import {
  formatParserFullReportTelegramMessage,
  formatParserStartTelegramMessage,
} from './utils/collector-telegram-format.utils';
import { sendTelegramReport } from './configs/telegram.config';
import { windowList } from './configs/window.config';
import type { CollectorStats, ParserStats } from './types/parser-stats.types';
import type { CollectorEntry } from './types/collector-entry.types';

const collectorEntryList: CollectorEntry[] = [
  { collect: collectMvrv, statKey: 'mvrv' },
  { collect: collectStablecoinSupplyRatio, statKey: 'stablecoinSupplyRatio' },
  { collect: collectSopr, statKey: 'sopr' },
  { collect: collectSoprRatio, statKey: 'soprRatio' },
  { collect: collectRealizedPrice, statKey: 'realizedPrice' },
  { collect: collectUtxoRealizedPriceAgeDistribution, statKey: 'utxoRealizedPriceAgeDistribution' },
];

function createEmptyCollectorStats(): CollectorStats {
  return { total: 0, byWindow: {} };
}

async function main() {
  const stats: ParserStats = {
    startedAt: Date.now(),
    mvrv: createEmptyCollectorStats(),
    stablecoinSupplyRatio: createEmptyCollectorStats(),
    sopr: createEmptyCollectorStats(),
    soprRatio: createEmptyCollectorStats(),
    realizedPrice: createEmptyCollectorStats(),
    utxoRealizedPriceAgeDistribution: createEmptyCollectorStats(),
    errorList: [],
  };

  const metricList = [
    'MVRV',
    'SSR',
    'SOPR',
    'SOPR Ratio',
    'Realized Price',
    'UTXO RP Age Dist',
  ];

  reportAppEvent('CryptoQuant parser started');
  await sendTelegramReport(
    formatParserStartTelegramMessage({ metricList, windowList: [...windowList] }),
  );

  reportAppEvent('Checking database connection...');
  await queryClient`SELECT 1`;
  reportAppEvent('Database connected');

  for (const entry of collectorEntryList) {
    const result = await entry.collect();
    stats[entry.statKey] = { total: result.recordCount, byWindow: result.recordCountByWindow };
    stats.errorList.push(...result.errorList);
  }

  await queryClient.end();

  const reportMessage = formatParserFullReportTelegramMessage(stats);
  reportAppEvent('CryptoQuant parser finished');
  reportAppEvent(reportMessage);

  try {
    await sendTelegramReport(reportMessage);
  } finally {
    await flushAndClosePinoLogger();
    process.exit(0);
  }
}

main().catch(async (error) => {
  reportAppError('Fatal error', error);

  try {
    const message = error instanceof Error ? error.message : String(error);
    await sendTelegramReport(`💥 CryptoQuant parser: fatal error\n\n${message}`);
  } finally {
    await flushAndClosePinoLogger();
    process.exit(1);
  }
});
