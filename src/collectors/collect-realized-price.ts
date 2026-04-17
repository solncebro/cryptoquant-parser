import type { RealizedPriceDataRaw } from '@solncebro/cryptoquant-sdk';
import { database } from '../database/connection';
import { realizedPriceHistory } from '../database/schema';
import { cryptoquant } from '../cryptoquant';
import { createCollector, parseTimeField } from './shared';

const collectRealizedPrice = createCollector<RealizedPriceDataRaw>({
  tag: 'realized-price',
  table: realizedPriceHistory,
  fetchPage: (params) =>
    cryptoquant.btc.marketIndicator.getRealizedPrice(params),
  insertPage: async (itemList, context) => {
    const rowList = itemList.map((item) => ({
      window: context.window,
      time: parseTimeField(item),
      realizedPrice: item.realizedPrice,
    }));

    await database.insert(realizedPriceHistory).values(rowList).onConflictDoNothing();
  },
});

export { collectRealizedPrice };
