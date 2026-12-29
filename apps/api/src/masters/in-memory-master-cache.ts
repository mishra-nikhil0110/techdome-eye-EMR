import { Injectable } from '@nestjs/common';
import type { CachedRead, MasterCache, MasterList } from './master-cache';

@Injectable()
export class InMemoryMasterCache implements MasterCache {
  private readonly values = new Map<MasterList, unknown>();
  private readonly versions = new Map<MasterList, number>();

  async read<T>(list: MasterList, load: () => Promise<T>): Promise<CachedRead<T>> {
    if (this.values.has(list)) {
      return { value: this.values.get(list) as T, status: 'HIT' };
    }
    const version = this.versionOf(list);
    const value = await load();
    if (version === this.versionOf(list)) {
      this.values.set(list, value);
    }
    return { value, status: 'MISS' };
  }

  invalidate(list: MasterList): Promise<void> {
    this.versions.set(list, this.versionOf(list) + 1);
    this.values.delete(list);
    return Promise.resolve();
  }

  private versionOf(list: MasterList): number {
    return this.versions.get(list) ?? 0;
  }
}
