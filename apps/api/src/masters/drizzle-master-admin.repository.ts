import { Inject, Injectable } from '@nestjs/common';
import { BED_CATEGORIES } from '@eye-emr/shared';
import type {
  AdminComplaint,
  AdminMedicine,
  AdminService,
  BedCategory,
  NamedItem,
  SaveComplaintInput,
  SaveMedicineInput,
  SaveRatesInput,
  SaveServiceInput,
} from '@eye-emr/shared';
import { asc, eq, sql } from 'drizzle-orm';
import { DatabaseContext } from '../database/database-context';
import {
  complaints,
  medicines,
  medicineSalts,
  rateListItems,
  salts,
  services,
} from '../database/schema';
import type { MasterAdminRepository } from './master-admin.repository';

@Injectable()
export class DrizzleMasterAdminRepository implements MasterAdminRepository {
  constructor(@Inject(DatabaseContext) private readonly database: DatabaseContext) {}

  listComplaints(): Promise<AdminComplaint[]> {
    return this.database.executor.select().from(complaints).orderBy(asc(complaints.name));
  }

  listMedicines(): Promise<AdminMedicine[]> {
    return this.database.executor
      .select({
        id: medicines.id,
        name: medicines.name,
        eyeRelated: medicines.eyeRelated,
        isDefault: medicines.isDefault,
        isActive: medicines.isActive,
        defaultDose: medicines.defaultDose,
        defaultFrequency: medicines.defaultFrequency,
        defaultDays: medicines.defaultDays,
        salts: sql<
          NamedItem[]
        >`json_agg(json_build_object('id', ${salts.id}, 'name', ${salts.name}) order by ${salts.name})`,
      })
      .from(medicines)
      .innerJoin(medicineSalts, eq(medicineSalts.medicineId, medicines.id))
      .innerJoin(salts, eq(salts.id, medicineSalts.saltId))
      .groupBy(medicines.id)
      .orderBy(asc(medicines.name));
  }

  listServices(): Promise<AdminService[]> {
    return this.database.executor
      .select({
        id: services.id,
        name: services.name,
        eyeRelated: services.eyeRelated,
        isDefault: services.isDefault,
        isActive: services.isActive,
        code: services.code,
        department: services.department,
        category: services.category,
        type: services.type,
        rateEditable: services.rateEditable,
        maxDiscountBps: services.maxDiscountBps,
        ratesPaise: sql<
          Record<BedCategory, number>
        >`json_object_agg(${rateListItems.bedCategory}, ${rateListItems.ratePaise})`,
      })
      .from(services)
      .innerJoin(rateListItems, eq(rateListItems.serviceId, services.id))
      .groupBy(services.id)
      .orderBy(asc(services.name));
  }

  async createSalt(name: string): Promise<NamedItem> {
    const [salt] = await this.database.executor.insert(salts).values({ name }).returning();
    return requireRow(salt);
  }

  async createComplaint(input: SaveComplaintInput): Promise<string> {
    const [row] = await this.database.executor
      .insert(complaints)
      .values(input)
      .returning({ id: complaints.id });
    return requireRow(row).id;
  }

  async updateComplaint(id: string, input: SaveComplaintInput): Promise<void> {
    await this.database.executor.update(complaints).set(input).where(eq(complaints.id, id));
  }

  async createMedicine({ saltIds, ...medicine }: SaveMedicineInput): Promise<string> {
    const [row] = await this.database.executor
      .insert(medicines)
      .values(medicine)
      .returning({ id: medicines.id });
    const { id } = requireRow(row);
    await this.addSalts(id, saltIds);
    return id;
  }

  async updateMedicine(id: string, { saltIds, ...medicine }: SaveMedicineInput): Promise<void> {
    const { executor } = this.database;
    await executor.update(medicines).set(medicine).where(eq(medicines.id, id));
    await executor.delete(medicineSalts).where(eq(medicineSalts.medicineId, id));
    await this.addSalts(id, saltIds);
  }

  async createService({ ratesPaise, ...service }: SaveServiceInput): Promise<string> {
    const [row] = await this.database.executor
      .insert(services)
      .values(service)
      .returning({ id: services.id });
    const { id } = requireRow(row);
    await this.saveRates(id, ratesPaise);
    return id;
  }

  async updateService(id: string, { ratesPaise, ...service }: SaveServiceInput): Promise<void> {
    await this.database.executor.update(services).set(service).where(eq(services.id, id));
    await this.saveRates(id, ratesPaise);
  }

  async updateRates(id: string, { ratesPaise, maxDiscountBps }: SaveRatesInput): Promise<void> {
    await this.database.executor
      .update(services)
      .set({ maxDiscountBps })
      .where(eq(services.id, id));
    await this.saveRates(id, ratesPaise);
  }

  private async addSalts(medicineId: string, saltIds: readonly string[]): Promise<void> {
    await this.database.executor
      .insert(medicineSalts)
      .values(saltIds.map((saltId) => ({ medicineId, saltId })));
  }

  private async saveRates(
    serviceId: string,
    ratesPaise: SaveRatesInput['ratesPaise'],
  ): Promise<void> {
    await this.database.executor
      .insert(rateListItems)
      .values(
        BED_CATEGORIES.map((bedCategory) => ({
          serviceId,
          bedCategory,
          ratePaise: ratesPaise[bedCategory],
        })),
      )
      .onConflictDoUpdate({
        target: [rateListItems.serviceId, rateListItems.bedCategory],
        set: { ratePaise: sql`excluded.rate_paise` },
      });
  }
}

function requireRow<T>(row: T | undefined): T {
  if (!row) {
    throw new Error('The master item was not saved');
  }
  return row;
}
