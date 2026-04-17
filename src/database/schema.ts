import { bigint, doublePrecision, jsonb, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

const mvrvHistory = pgTable(
  'mvrv_history',
  {
    window: text('window').notNull(),
    time: bigint('time', { mode: 'number' }).notNull(),
    marketValueToRealizedValue: doublePrecision('market_value_to_realized_value').notNull(),
  },
  (table) => [
    primaryKey({
      name: 'mvrv_history_pk',
      columns: [table.window, table.time],
    }),
  ],
);

const stablecoinSupplyRatioHistory = pgTable(
  'stablecoin_supply_ratio_history',
  {
    window: text('window').notNull(),
    time: bigint('time', { mode: 'number' }).notNull(),
    stablecoinSupplyRatio: doublePrecision('stablecoin_supply_ratio').notNull(),
  },
  (table) => [
    primaryKey({
      name: 'stablecoin_supply_ratio_history_pk',
      columns: [table.window, table.time],
    }),
  ],
);

const soprHistory = pgTable(
  'sopr_history',
  {
    window: text('window').notNull(),
    time: bigint('time', { mode: 'number' }).notNull(),
    spentOutputProfitRatio: doublePrecision('spent_output_profit_ratio').notNull(),
  },
  (table) => [
    primaryKey({
      name: 'sopr_history_pk',
      columns: [table.window, table.time],
    }),
  ],
);

const soprRatioHistory = pgTable(
  'sopr_ratio_history',
  {
    window: text('window').notNull(),
    time: bigint('time', { mode: 'number' }).notNull(),
    spentOutputProfitRatioRatio: doublePrecision('spent_output_profit_ratio_ratio').notNull(),
  },
  (table) => [
    primaryKey({
      name: 'sopr_ratio_history_pk',
      columns: [table.window, table.time],
    }),
  ],
);

const realizedPriceHistory = pgTable(
  'realized_price_history',
  {
    window: text('window').notNull(),
    time: bigint('time', { mode: 'number' }).notNull(),
    realizedPrice: doublePrecision('realized_price').notNull(),
  },
  (table) => [
    primaryKey({
      name: 'realized_price_history_pk',
      columns: [table.window, table.time],
    }),
  ],
);

const utxoRealizedPriceAgeDistributionHistory = pgTable(
  'utxo_realized_price_age_distribution_history',
  {
    window: text('window').notNull(),
    time: bigint('time', { mode: 'number' }).notNull(),
    buckets: jsonb('buckets').notNull(),
  },
  (table) => [
    primaryKey({
      name: 'utxo_rprice_age_dist_history_pk',
      columns: [table.window, table.time],
    }),
  ],
);

export {
  mvrvHistory,
  stablecoinSupplyRatioHistory,
  soprHistory,
  soprRatioHistory,
  realizedPriceHistory,
  utxoRealizedPriceAgeDistributionHistory,
};
