import type { SpentOutputProfitRatioDataRaw } from '@solncebro/cryptoquant-sdk';
import { database } from '../database/connection';
import { soprHistory } from '../database/schema';
import { cryptoquant } from '../cryptoquant';
import { createCollector, parseTimeField } from './shared';

const collectSopr = createCollector<SpentOutputProfitRatioDataRaw>({
  tag: 'sopr',
  table: soprHistory,
  fetchPage: (params) =>
    cryptoquant.btc.marketIndicator.getSpentOutputProfitRatio(params),
  insertPage: async (itemList, context) => {
    const rowList = itemList.map((item) => ({
      window: context.window,
      time: parseTimeField(item),
      spentOutputProfitRatio: item.sopr,
    }));

    await database.insert(soprHistory).values(rowList).onConflictDoNothing();
  },
});

export { collectSopr };
