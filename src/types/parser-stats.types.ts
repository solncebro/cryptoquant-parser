interface CollectorStats {
  total: number;
  byWindow: Record<string, number>;
}

interface ParserStats {
  startedAt: number;
  mvrv: CollectorStats;
  stablecoinSupplyRatio: CollectorStats;
  sopr: CollectorStats;
  soprRatio: CollectorStats;
  realizedPrice: CollectorStats;
  utxoRealizedPriceAgeDistribution: CollectorStats;
  errorList: string[];
}

export type { CollectorStats, ParserStats };
