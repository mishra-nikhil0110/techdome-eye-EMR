import { Inject, Injectable } from '@nestjs/common';
import type {
  BedCategory,
  ClinicalItem,
  DiagnosisItem,
  MedicineItem,
  NamedItem,
} from '@eye-emr/shared';
import { eq, sql } from 'drizzle-orm';
import { DatabaseContext } from '../database/database-context';
import {
  complaints,
  diagnoses,
  historyConditions,
  medicines,
  medicineSalts,
  rateListItems,
  salts,
  services,
} from '../database/schema';
import type { HistoryCondition, MasterRepository, ServiceRecord } from './master.repository';

@Injectable()
export class DrizzleMasterRepository implements MasterRepository {
  constructor(@Inject(DatabaseContext) private readonly database: DatabaseContext) {}

  listComplaints(): Promise<ClinicalItem[]> {
    return this.database.executor
      .select({
        id: complaints.id,
        name: complaints.name,
        eyeRelated: complaints.eyeRelated,
        isDefault: complaints.isDefault,
      })
      .from(complaints)
      .where(eq(complaints.isActive, true));
  }

  listSalts(): Promise<NamedItem[]> {
    return this.database.executor.select({ id: salts.id, name: salts.name }).from(salts);
  }

  listHistoryConditions(): Promise<HistoryCondition[]> {
    return this.database.executor.select().from(historyConditions);
  }

  listDiagnoses(): Promise<DiagnosisItem[]> {
    return this.database.executor
      .select({
        id: diagnoses.id,
        name: diagnoses.name,
        eyeRelated: diagnoses.eyeRelated,
        isDefault: diagnoses.isDefault,
        icdCode: diagnoses.icdCode,
      })
      .from(diagnoses)
      .where(eq(diagnoses.isActive, true));
  }

  listMedicines(): Promise<MedicineItem[]> {
    return this.database.executor
      .select({
        id: medicines.id,
        name: medicines.name,
        eyeRelated: medicines.eyeRelated,
        isDefault: medicines.isDefault,
        defaultDose: medicines.defaultDose,
        defaultFrequency: medicines.defaultFrequency,
        defaultDays: medicines.defaultDays,
        salts: sql<string[]>`json_agg(${salts.name} order by ${salts.name})`,
      })
      .from(medicines)
      .innerJoin(medicineSalts, eq(medicineSalts.medicineId, medicines.id))
      .innerJoin(salts, eq(salts.id, medicineSalts.saltId))
      .where(eq(medicines.isActive, true))
      .groupBy(medicines.id);
  }

  listServices(): Promise<ServiceRecord[]> {
    return this.database.executor
      .select({
        id: services.id,
        name: services.name,
        eyeRelated: services.eyeRelated,
        isDefault: services.isDefault,
        code: services.code,
        department: services.department,
        category: services.category,
        isActive: services.isActive,
        maxDiscountBps: services.maxDiscountBps,
        ratesPaise: sql<
          Record<BedCategory, number>
        >`json_object_agg(${rateListItems.bedCategory}, ${rateListItems.ratePaise})`,
      })
      .from(services)
      .innerJoin(rateListItems, eq(rateListItems.serviceId, services.id))
      .groupBy(services.id);
  }
}
