import type { SpentOutputProfitRatioRatioDataRaw } from '@solncebro/cryptoquant-sdk';
import { database } from '../database/connection';
import { soprRatioHistory } from '../database/schema';
import { cryptoquant } from '../cryptoquant';
import { createCollector, parseTimeField } from './shared';

const collectSoprRatio = createCollector<SpentOutputProfitRatioRatioDataRaw>({
  tag: 'sopr-ratio',
  table: soprRatioHistory,
  fetchPage: (params) =>
    cryptoquant.btc.marketIndicator.getSpentOutputProfitRatioRatio(params),
  insertPage: async (itemList, context) => {
    const rowList = itemList.map((item) => ({
      window: context.window,
      time: parseTimeField(item),
      spentOutputProfitRatioRatio: item.soprRatio,
    }));

    await database.insert(soprRatioHistory).values(rowList).onConflictDoNothing();
  },
});

export { collectSoprRatio };
