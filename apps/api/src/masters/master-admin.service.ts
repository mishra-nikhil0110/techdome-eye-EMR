import { Inject, Injectable } from '@nestjs/common';
import type {
  AdminComplaint,
  AdminMedicine,
  AdminService,
  NamedItem,
  SaveComplaintInput,
  SaveMedicineInput,
  SaveRatesInput,
  SaveServiceInput,
} from '@eye-emr/shared';
import { AUDIT_REPOSITORY } from '../audit/audit.repository';
import type { AuditRepository } from '../audit/audit.repository';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { UNIT_OF_WORK } from '../database/unit-of-work';
import type { UnitOfWork } from '../database/unit-of-work';
import { rejectDuplicates } from './duplicate-guard';
import { MASTER_ADMIN_REPOSITORY } from './master-admin.repository';
import type { MasterAdminRepository } from './master-admin.repository';
import { MASTER_CACHE } from './master-cache';
import type { MasterCache, MasterList } from './master-cache';
import { MasterService } from './master.service';

interface MasterWrite {
  readonly list: MasterList;
  readonly before?: NamedItem;
  readonly after: object;
  readonly save: () => Promise<string>;
}

@Injectable()
export class MasterAdminService {
  constructor(
    @Inject(MASTER_ADMIN_REPOSITORY) private readonly masters: MasterAdminRepository,
    @Inject(MasterService) private readonly masterService: MasterService,
    @Inject(MASTER_CACHE) private readonly cache: MasterCache,
    @Inject(AUDIT_REPOSITORY) private readonly audit: AuditRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  listComplaints(): Promise<AdminComplaint[]> {
    return this.masters.listComplaints();
  }

  listMedicines(): Promise<AdminMedicine[]> {
    return this.masters.listMedicines();
  }

  listServices(): Promise<AdminService[]> {
    return this.masters.listServices();
  }

  async createSalt(name: string, userId: string): Promise<NamedItem> {
    const save = async () => (await this.masters.createSalt(name)).id;
    return { id: await this.write({ list: 'salts', after: { name }, save }, userId), name };
  }

  async createComplaint(input: SaveComplaintInput, userId: string): Promise<AdminComplaint> {
    const save = () => this.masters.createComplaint(input);
    const id = await this.write({ list: 'complaints', after: input, save }, userId);
    return { ...input, id, isDefault: false };
  }

  async updateComplaint(id: string, input: SaveComplaintInput, userId: string): Promise<void> {
    const before = requireItem(await this.masters.listComplaints(), id);
    const save = async () => {
      await this.masters.updateComplaint(id, input);
      return id;
    };
    await this.write({ list: 'complaints', before, after: input, save }, userId);
  }

  async createMedicine(input: SaveMedicineInput, userId: string): Promise<NamedItem> {
    await this.requireSalts(input.saltIds);
    const save = () => this.masters.createMedicine(input);
    const id = await this.write({ list: 'medicines', after: input, save }, userId);
    return { id, name: input.name };
  }

  async updateMedicine(id: string, input: SaveMedicineInput, userId: string): Promise<void> {
    await this.requireSalts(input.saltIds);
    const before = requireItem(await this.masters.listMedicines(), id);
    const save = async () => {
      await this.masters.updateMedicine(id, input);
      return id;
    };
    await this.write({ list: 'medicines', before, after: input, save }, userId);
  }

  async createService(input: SaveServiceInput, userId: string): Promise<NamedItem> {
    const save = () => this.masters.createService(input);
    const id = await this.write({ list: 'services', after: input, save }, userId);
    return { id, name: input.name };
  }

  async updateService(id: string, input: SaveServiceInput, userId: string): Promise<void> {
    const before = requireItem(await this.masters.listServices(), id);
    if (before.department !== input.department) {
      const message = 'The department cannot be changed after the service is saved';
      throw new AppError('VALIDATION_FAILED', message, { department: message });
    }
    const save = async () => {
      await this.masters.updateService(id, input);
      return id;
    };
    await this.write({ list: 'services', before, after: input, save }, userId);
  }

  async updateRates(id: string, input: SaveRatesInput, userId: string): Promise<void> {
    const before = requireItem(await this.masters.listServices(), id);
    const save = async () => {
      await this.masters.updateRates(id, input);
      return id;
    };
    await this.write({ list: 'services', before, after: input, save }, userId);
  }

  private async write(change: MasterWrite, userId: string): Promise<string> {
    const { list, before, after, save } = change;
    const id = await rejectDuplicates(() =>
      this.unitOfWork.run(async () => {
        const entityId = await save();
        await this.audit.record({
          entity: list,
          entityId,
          action: before ? 'UPDATE' : 'CREATE',
          ...(before && { before }),
          after,
          userId,
          at: this.clock.now(),
        });
        return entityId;
      }),
    );
    await this.cache.invalidate(list);
    return id;
  }

  private async requireSalts(ids: readonly string[]): Promise<void> {
    for (const id of ids) {
      await this.masterService.requireSalt(id);
    }
  }
}

function requireItem<T extends NamedItem>(items: readonly T[], id: string): T {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) {
    throw new AppError('NOT_FOUND', 'This item is not in the master list');
  }
  return item;
}
