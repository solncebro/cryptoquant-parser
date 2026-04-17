import type { UnspentTransactionOutputRealizedPriceAgeDistributionDataRaw } from '@solncebro/cryptoquant-sdk';
import { database } from '../database/connection';
import { utxoRealizedPriceAgeDistributionHistory } from '../database/schema';
import { cryptoquant } from '../cryptoquant';
import { createCollector, parseTimeField } from './shared';

function extractBuckets(
  item: UnspentTransactionOutputRealizedPriceAgeDistributionDataRaw,
): Record<string, number> {
  const buckets: Record<string, number> = {};

  for (const [key, value] of Object.entries(item)) {
    if (key === 'date' || key === 'datetime' || key === 'blockheight') {
      continue;
    }

    if (typeof value === 'number') {
      buckets[key] = value;
    }
  }

  return buckets;
}

const collectUtxoRealizedPriceAgeDistribution =
  createCollector<UnspentTransactionOutputRealizedPriceAgeDistributionDataRaw>({
    tag: 'utxo-realized-price-age-distribution',
    table: utxoRealizedPriceAgeDistributionHistory,
    fetchPage: (params) =>
      cryptoquant.btc.marketIndicator.getUnspentTransactionOutputRealizedPriceAgeDistribution(
        params,
      ),
    insertPage: async (itemList, context) => {
      const rowList = itemList.map((item) => ({
        window: context.window,
        time: parseTimeField(item),
        buckets: extractBuckets(item),
      }));

      await database
        .insert(utxoRealizedPriceAgeDistributionHistory)
        .values(rowList)
        .onConflictDoNothing();
    },
  });

export { collectUtxoRealizedPriceAgeDistribution };
