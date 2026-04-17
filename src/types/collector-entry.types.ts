import type { CollectorResult } from '../collectors/shared.types';
import type { ParserStats } from './parser-stats.types';

interface CollectorEntry {
  collect: () => Promise<CollectorResult>;
  statKey: keyof Omit<ParserStats, 'startedAt' | 'errorList'>;
}

export type { CollectorEntry };
