import { Inject, Injectable } from '@nestjs/common';
import { rankByName, rankByText } from '@eye-emr/shared';
import type {
  ClinicalItem,
  DiagnosisItem,
  Eye,
  HistorySearch,
  MedicineItem,
  NamedItem,
  ServiceItem,
  ServiceSearch,
} from '@eye-emr/shared';
import { AppError } from '../common/errors/app-error';
import { MASTER_CACHE } from './master-cache';
import type { CachedRead, MasterCache } from './master-cache';
import { MASTER_REPOSITORY } from './master.repository';
import type { MasterRepository, ServiceRecord } from './master.repository';

const RESULT_LIMIT = 20;

@Injectable()
export class MasterService {
  constructor(
    @Inject(MASTER_REPOSITORY) private readonly masters: MasterRepository,
    @Inject(MASTER_CACHE) private readonly cache: MasterCache,
  ) {}

  async searchComplaints(query: string): Promise<CachedRead<readonly ClinicalItem[]>> {
    const { value, status } = await this.readComplaints();
    return { value: rankByName(startingItems(value, query), query).slice(0, RESULT_LIMIT), status };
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

  async searchDiagnoses(query: string): Promise<CachedRead<readonly DiagnosisItem[]>> {
    const { value, status } = await this.readDiagnoses();
    const items = rankByText(startingItems(value, query), query, (item) => [
      item.name,
      item.icdCode,
    ]);
    return { value: items.slice(0, RESULT_LIMIT), status };
  }

  async searchMedicines(query: string): Promise<CachedRead<readonly MedicineItem[]>> {
    const { value, status } = await this.readMedicines();
    const items = rankByText(startingItems(value, query), query, (item) => [
      item.name,
      ...item.salts,
    ]);
    return { value: items.slice(0, RESULT_LIMIT), status };
  }

  async searchServices(search: ServiceSearch): Promise<CachedRead<readonly ServiceItem[]>> {
    const { q, category } = search;
    const { value, status } = await this.readServices();
    const inCategory = value.filter(
      (item) => item.isActive && (!category || item.category === category),
    );
    const items = rankByText(startingItems(inCategory, q), q, (item) => [
      item.name,
      item.code,
      item.department,
      item.category,
    ]);
    return { value: items.slice(0, RESULT_LIMIT), status };
  }

  async requireDiagnosis(id: string, eye: Eye | undefined): Promise<DiagnosisItem> {
    const { value } = await this.readDiagnoses();
    return withValidEye(requireItem(value, id, 'diagnosisId'), eye);
  }

  async requireMedicine(id: string, eye: Eye | undefined): Promise<MedicineItem> {
    const { value } = await this.readMedicines();
    return withValidEye(requireItem(value, id, 'medicineId'), eye);
  }

  async requireService(
    id: string,
    categories: readonly ServiceItem['category'][],
    eye: Eye | undefined,
  ): Promise<ServiceItem> {
    const { value } = await this.readServices();
    const items = value.filter((item) => item.isActive && categories.includes(item.category));
    return withValidEye(requireItem(items, id, 'serviceId'), eye);
  }

  async getServices(ids: readonly string[]): Promise<ReadonlyMap<string, ServiceItem>> {
    const { value } = await this.readServices();
    const services = value.filter((item) => ids.includes(item.id));
    return new Map(services.map((item) => [item.id, item]));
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

  private readDiagnoses(): Promise<CachedRead<DiagnosisItem[]>> {
    return this.cache.read('diagnoses', () => this.masters.listDiagnoses());
  }

  private readMedicines(): Promise<CachedRead<MedicineItem[]>> {
    return this.cache.read('medicines', () => this.masters.listMedicines());
  }

  private readServices(): Promise<CachedRead<ServiceRecord[]>> {
    return this.cache.read('services', () => this.masters.listServices());
  }

  private readSalts(): Promise<CachedRead<NamedItem[]>> {
    return this.cache.read('salts', () => this.masters.listSalts());
  }
}

const startingItems = <T extends ClinicalItem>(items: readonly T[], query: string): readonly T[] =>
  query ? items : items.filter((item) => item.isDefault);

function withValidEye<T extends ClinicalItem>(item: T, eye: Eye | undefined): T {
  if (item.eyeRelated !== (eye !== undefined)) {
    throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields', {
      eye: item.eyeRelated ? 'Choose the eye' : `${item.name} does not take an eye`,
    });
  }
  return item;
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
