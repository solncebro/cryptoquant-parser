import type { StablecoinSupplyRatioDataRaw } from '@solncebro/cryptoquant-sdk';
import { database } from '../database/connection';
import { stablecoinSupplyRatioHistory } from '../database/schema';
import { cryptoquant } from '../cryptoquant';
import { createCollector, parseTimeField } from './shared';

const collectStablecoinSupplyRatio = createCollector<StablecoinSupplyRatioDataRaw>({
  tag: 'stablecoin-supply-ratio',
  table: stablecoinSupplyRatioHistory,
  fetchPage: (params) =>
    cryptoquant.btc.marketIndicator.getStablecoinSupplyRatio(params),
  insertPage: async (itemList, context) => {
    const rowList = itemList.map((item) => ({
      window: context.window,
      time: parseTimeField(item),
      stablecoinSupplyRatio: Number(item.stablecoinSupplyRatio),
    }));

    await database
      .insert(stablecoinSupplyRatioHistory)
      .values(rowList)
      .onConflictDoNothing();
  },
});

export { collectStablecoinSupplyRatio };
