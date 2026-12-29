import { Inject, Injectable } from '@nestjs/common';
import { rankByName } from '@eye-emr/shared';
import type { ClinicalItem, HistorySearch, NamedItem } from '@eye-emr/shared';
import { AppError } from '../common/errors/app-error';
import { MASTER_CACHE } from './master-cache';
import type { CachedRead, MasterCache } from './master-cache';
import { MASTER_REPOSITORY } from './master.repository';
import type { MasterRepository } from './master.repository';

const RESULT_LIMIT = 20;

@Injectable()
export class MasterService {
  constructor(
    @Inject(MASTER_REPOSITORY) private readonly masters: MasterRepository,
    @Inject(MASTER_CACHE) private readonly cache: MasterCache,
  ) {}

  async searchComplaints(query: string): Promise<CachedRead<readonly ClinicalItem[]>> {
    const { value, status } = await this.readComplaints();
    const items = query ? value : value.filter((item) => item.isDefault);
    return { value: rankByName(items, query).slice(0, RESULT_LIMIT), status };
  }

  async searchSalts(query: string): Promise<CachedRead<readonly NamedItem[]>> {
    const { value, status } = await this.readSalts();
    return { value: rankByName(value, query).slice(0, RESULT_LIMIT), status };
  }

  async searchHistory({ q, type }: HistorySearch): Promise<CachedRead<readonly NamedItem[]>> {
    const { value, status } = await this.cache.read('historyConditions', () =>
      this.masters.listHistoryConditions(),
    );
    const items = value.filter((item) => item.type === type);
    return { value: rankByName(items, q).slice(0, RESULT_LIMIT), status };
  }

  async requireComplaint(id: string): Promise<ClinicalItem> {
    const { value } = await this.readComplaints();
    return requireItem(value, id, 'complaintId');
  }

  async requireSalt(id: string): Promise<NamedItem> {
    const { value } = await this.readSalts();
    return requireItem(value, id, 'saltId');
  }

  private readComplaints(): Promise<CachedRead<ClinicalItem[]>> {
    return this.cache.read('complaints', () => this.masters.listComplaints());
  }

  private readSalts(): Promise<CachedRead<NamedItem[]>> {
    return this.cache.read('salts', () => this.masters.listSalts());
  }
}

function requireItem<T extends NamedItem>(items: readonly T[], id: string, field: string): T {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) {
    throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields', {
      [field]: 'Choose an item from the list',
    });
  }
  return item;
}
