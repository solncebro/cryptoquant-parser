BEGIN;

DROP TABLE IF EXISTS mvrv_history CASCADE;
DROP TABLE IF EXISTS stablecoin_supply_ratio_history CASCADE;
DROP TABLE IF EXISTS sopr_history CASCADE;
DROP TABLE IF EXISTS sopr_ratio_history CASCADE;
DROP TABLE IF EXISTS realized_price_history CASCADE;
DROP TABLE IF EXISTS utxo_realized_price_age_distribution_history CASCADE;

CREATE TABLE mvrv_history (
  "window" text NOT NULL,
  "time" bigint NOT NULL,
  market_value_to_realized_value double precision NOT NULL,
  CONSTRAINT mvrv_history_pk PRIMARY KEY ("window", "time")
) PARTITION BY LIST ("window");

CREATE TABLE mvrv_history_day PARTITION OF mvrv_history FOR VALUES IN ('day');
CREATE TABLE mvrv_history_hour PARTITION OF mvrv_history FOR VALUES IN ('hour');

CREATE TABLE stablecoin_supply_ratio_history (
  "window" text NOT NULL,
  "time" bigint NOT NULL,
  stablecoin_supply_ratio double precision NOT NULL,
  CONSTRAINT stablecoin_supply_ratio_history_pk PRIMARY KEY ("window", "time")
) PARTITION BY LIST ("window");

CREATE TABLE stablecoin_supply_ratio_history_day PARTITION OF stablecoin_supply_ratio_history FOR VALUES IN ('day');
CREATE TABLE stablecoin_supply_ratio_history_hour PARTITION OF stablecoin_supply_ratio_history FOR VALUES IN ('hour');

CREATE TABLE sopr_history (
  "window" text NOT NULL,
  "time" bigint NOT NULL,
  spent_output_profit_ratio double precision NOT NULL,
  CONSTRAINT sopr_history_pk PRIMARY KEY ("window", "time")
) PARTITION BY LIST ("window");

CREATE TABLE sopr_history_day PARTITION OF sopr_history FOR VALUES IN ('day');
CREATE TABLE sopr_history_hour PARTITION OF sopr_history FOR VALUES IN ('hour');

CREATE TABLE sopr_ratio_history (
  "window" text NOT NULL,
  "time" bigint NOT NULL,
  spent_output_profit_ratio_ratio double precision NOT NULL,
  CONSTRAINT sopr_ratio_history_pk PRIMARY KEY ("window", "time")
) PARTITION BY LIST ("window");

CREATE TABLE sopr_ratio_history_day PARTITION OF sopr_ratio_history FOR VALUES IN ('day');
CREATE TABLE sopr_ratio_history_hour PARTITION OF sopr_ratio_history FOR VALUES IN ('hour');

CREATE TABLE realized_price_history (
  "window" text NOT NULL,
  "time" bigint NOT NULL,
  realized_price double precision NOT NULL,
  CONSTRAINT realized_price_history_pk PRIMARY KEY ("window", "time")
) PARTITION BY LIST ("window");

CREATE TABLE realized_price_history_day PARTITION OF realized_price_history FOR VALUES IN ('day');
CREATE TABLE realized_price_history_hour PARTITION OF realized_price_history FOR VALUES IN ('hour');

CREATE TABLE utxo_realized_price_age_distribution_history (
  "window" text NOT NULL,
  "time" bigint NOT NULL,
  buckets jsonb NOT NULL,
  CONSTRAINT utxo_rprice_age_dist_history_pk PRIMARY KEY ("window", "time")
) PARTITION BY LIST ("window");

CREATE TABLE utxo_realized_price_age_distribution_history_day PARTITION OF utxo_realized_price_age_distribution_history FOR VALUES IN ('day');
CREATE TABLE utxo_realized_price_age_distribution_history_hour PARTITION OF utxo_realized_price_age_distribution_history FOR VALUES IN ('hour');

COMMIT;
