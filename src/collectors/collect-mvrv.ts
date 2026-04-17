import type { MarketValueToRealizedValueDataRaw } from '@solncebro/cryptoquant-sdk';
import { database } from '../database/connection';
import { mvrvHistory } from '../database/schema';
import { cryptoquant } from '../cryptoquant';
import { createCollector, parseTimeField } from './shared';

const collectMvrv = createCollector<MarketValueToRealizedValueDataRaw>({
  tag: 'mvrv',
  table: mvrvHistory,
  fetchPage: (params) =>
    cryptoquant.btc.marketIndicator.getMarketValueToRealizedValue(params),
  insertPage: async (itemList, context) => {
    const rowList = itemList.map((item) => ({
      window: context.window,
      time: parseTimeField(item),
      marketValueToRealizedValue: item.mvrv,
    }));

    await database.insert(mvrvHistory).values(rowList).onConflictDoNothing();
  },
});

export { collectMvrv };
