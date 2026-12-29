export const MASTER_CACHE = Symbol('MASTER_CACHE');

export type MasterList =
  'complaints' | 'salts' | 'historyConditions' | 'diagnoses' | 'medicines' | 'services';
export type CacheStatus = 'HIT' | 'MISS';

export interface CachedRead<T> {
  readonly value: T;
  readonly status: CacheStatus;
}

export interface MasterCache {
  read<T>(list: MasterList, load: () => Promise<T>): Promise<CachedRead<T>>;
  invalidate(list: MasterList): Promise<void>;
}
