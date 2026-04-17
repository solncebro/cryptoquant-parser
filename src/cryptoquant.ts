import { CryptoQuant } from '@solncebro/cryptoquant-sdk';
import { config } from './config';

const cryptoquant = new CryptoQuant(config.cryptoquantApiKey);

export { cryptoquant };
