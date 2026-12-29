import { Inject, Injectable } from '@nestjs/common';
import type {
  AddDiagnosisInput,
  AddOrderInput,
  Consultation,
  SurgeryAdviceInput,
} from '@eye-emr/shared';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { DatabaseContext } from '../database/database-context';
import {
  diagnoses,
  investigationOrders,
  medicines,
  medicineSalts,
  patientAllergies,
  salts,
  services,
  surgeryAdvices,
  users,
  visitDiagnoses,
  visitMedicines,
  visits,
} from '../database/schema';
import type {
  AllergyClash,
  ConsultationEntry,
  ConsultationRepository,
  MedicineRecord,
  NewMedicine,
} from './consultation.repository';

const ENTRY_TABLES = {
  diagnosis: visitDiagnoses,
  medicine: visitMedicines,
  order: investigationOrders,
} as const;

type EntryTable = (typeof ENTRY_TABLES)[ConsultationEntry] | typeof surgeryAdvices;

const activeIn = (table: EntryTable, visitId: string) =>
  and(eq(table.visitId, visitId), isNull(table.deletedAt));

@Injectable()
export class DrizzleConsultationRepository implements ConsultationRepository {
  constructor(
    @Inject(DatabaseContext) private readonly database: DatabaseContext,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  listDiagnoses(visitId: string): Promise<Consultation['diagnoses']> {
    return this.database.executor
      .select({
        id: visitDiagnoses.id,
        name: diagnoses.name,
        icdCode: diagnoses.icdCode,
        eye: visitDiagnoses.eye,
        isPrimary: visitDiagnoses.isPrimary,
      })
      .from(visitDiagnoses)
      .innerJoin(diagnoses, eq(diagnoses.id, visitDiagnoses.diagnosisId))
      .where(activeIn(visitDiagnoses, visitId))
      .orderBy(asc(visitDiagnoses.createdAt));
  }

  listMedicines(visitId: string): Promise<MedicineRecord[]> {
    return this.database.executor
      .select({
        id: visitMedicines.id,
        name: medicines.name,
        eye: visitMedicines.eye,
        dose: visitMedicines.dose,
        frequency: visitMedicines.frequency,
        days: visitMedicines.days,
        overrideReason: visitMedicines.allergyOverrideReason,
        decidedAt: visitMedicines.updatedAt,
      })
      .from(visitMedicines)
      .innerJoin(medicines, eq(medicines.id, visitMedicines.medicineId))
      .where(activeIn(visitMedicines, visitId))
      .orderBy(asc(visitMedicines.createdAt));
  }

  listClashes(visitId: string): Promise<AllergyClash[]> {
    return this.database.executor
      .select({
        visitMedicineId: visitMedicines.id,
        salt: salts.name,
        recordedAt: patientAllergies.createdAt,
      })
      .from(visitMedicines)
      .innerJoin(visits, eq(visits.id, visitMedicines.visitId))
      .innerJoin(medicineSalts, eq(medicineSalts.medicineId, visitMedicines.medicineId))
      .innerJoin(salts, eq(salts.id, medicineSalts.saltId))
      .innerJoin(
        patientAllergies,
        and(
          eq(patientAllergies.patientId, visits.patientId),
          eq(patientAllergies.saltId, medicineSalts.saltId),
          isNull(patientAllergies.deletedAt),
        ),
      )
      .where(activeIn(visitMedicines, visitId))
      .orderBy(asc(salts.name));
  }

  listOrders(visitId: string): Promise<Consultation['orders']> {
    return this.database.executor
      .select({
        id: investigationOrders.id,
        name: services.name,
        eye: investigationOrders.eye,
      })
      .from(investigationOrders)
      .innerJoin(services, eq(services.id, investigationOrders.serviceId))
      .where(activeIn(investigationOrders, visitId))
      .orderBy(asc(investigationOrders.createdAt));
  }

  async findSurgeryAdvice(visitId: string): Promise<Consultation['surgeryAdvice']> {
    const [advice] = await this.database.executor
      .select({
        packageServiceId: surgeryAdvices.packageServiceId,
        packageName: services.name,
        eye: surgeryAdvices.eye,
        priority: surgeryAdvices.priority,
        counselorNote: surgeryAdvices.counselorNote,
        advisedBy: users.displayName,
      })
      .from(surgeryAdvices)
      .innerJoin(services, eq(services.id, surgeryAdvices.packageServiceId))
      .innerJoin(users, eq(users.id, surgeryAdvices.updatedBy))
      .where(activeIn(surgeryAdvices, visitId));
    return advice ?? null;
  }

  async addDiagnosis(
    visitId: string,
    input: AddDiagnosisInput & { readonly isPrimary: boolean },
    authorId: string,
  ): Promise<string | undefined> {
    const [row] = await this.database.executor
      .insert(visitDiagnoses)
      .values({ ...input, ...this.creation(visitId, authorId) })
      .onConflictDoNothing()
      .returning({ id: visitDiagnoses.id });
    return row?.id;
  }

  async makePrimary(visitId: string, id: string, authorId: string): Promise<void> {
    await this.database.executor
      .update(visitDiagnoses)
      .set({ isPrimary: true, ...this.revision(authorId) })
      .where(and(eq(visitDiagnoses.id, id), activeIn(visitDiagnoses, visitId)));
  }

  async addMedicine(
    visitId: string,
    input: NewMedicine,
    authorId: string,
  ): Promise<string | undefined> {
    const [row] = await this.database.executor
      .insert(visitMedicines)
      .values({ ...input, ...this.creation(visitId, authorId) })
      .onConflictDoNothing()
      .returning({ id: visitMedicines.id });
    return row?.id;
  }

  async overrideAllergy(
    visitId: string,
    id: string,
    reason: string,
    authorId: string,
  ): Promise<boolean> {
    const rows = await this.database.executor
      .update(visitMedicines)
      .set({ allergyOverrideReason: reason, ...this.revision(authorId) })
      .where(and(eq(visitMedicines.id, id), activeIn(visitMedicines, visitId)))
      .returning({ id: visitMedicines.id });
    return rows.length > 0;
  }

  async addOrder(
    visitId: string,
    input: AddOrderInput,
    authorId: string,
  ): Promise<string | undefined> {
    const [row] = await this.database.executor
      .insert(investigationOrders)
      .values({ ...input, ...this.creation(visitId, authorId) })
      .onConflictDoNothing()
      .returning({ id: investigationOrders.id });
    return row?.id;
  }

  async remove(
    entry: ConsultationEntry,
    visitId: string,
    id: string,
    authorId: string,
  ): Promise<boolean> {
    const table = ENTRY_TABLES[entry];
    const rows = await this.database.executor
      .update(table)
      .set(this.deletion(authorId))
      .where(and(eq(table.id, id), activeIn(table, visitId)))
      .returning({ id: table.id });
    return rows.length > 0;
  }

  async saveSurgeryAdvice(
    visitId: string,
    { counselorNote, ...input }: SurgeryAdviceInput,
    authorId: string,
  ): Promise<void> {
    const values = { ...input, counselorNote: counselorNote ?? null };
    const updated = await this.database.executor
      .update(surgeryAdvices)
      .set({ ...values, ...this.revision(authorId) })
      .where(activeIn(surgeryAdvices, visitId))
      .returning({ id: surgeryAdvices.id });
    if (updated.length === 0) {
      await this.database.executor
        .insert(surgeryAdvices)
        .values({ ...values, ...this.creation(visitId, authorId) });
    }
  }

  async removeSurgeryAdvice(visitId: string, authorId: string): Promise<boolean> {
    const rows = await this.database.executor
      .update(surgeryAdvices)
      .set(this.deletion(authorId))
      .where(activeIn(surgeryAdvices, visitId))
      .returning({ id: surgeryAdvices.id });
    return rows.length > 0;
  }

  private creation(visitId: string, authorId: string) {
    const now = this.clock.now();
    return { visitId, createdAt: now, createdBy: authorId, updatedAt: now, updatedBy: authorId };
  }

  private revision(authorId: string) {
    return { updatedAt: this.clock.now(), updatedBy: authorId };
  }

  private deletion(authorId: string) {
    return { deletedAt: this.clock.now(), ...this.revision(authorId) };
  }
}
