import { Inject, Injectable } from '@nestjs/common';
import type { AddAllergyInput, AddHistoryInput, Workup } from '@eye-emr/shared';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { DatabaseContext } from '../database/database-context';
import { patientAllergies, patientHistory, patients, salts } from '../database/schema';
import type { MedicalRecordRepository } from './medical-record.repository';

@Injectable()
export class DrizzleMedicalRecordRepository implements MedicalRecordRepository {
  constructor(
    @Inject(DatabaseContext) private readonly database: DatabaseContext,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  listAllergies(patientId: string): Promise<Workup['allergies']> {
    return this.database.executor
      .select({
        id: patientAllergies.id,
        saltId: patientAllergies.saltId,
        name: salts.name,
        reaction: patientAllergies.reaction,
      })
      .from(patientAllergies)
      .innerJoin(salts, eq(salts.id, patientAllergies.saltId))
      .where(and(eq(patientAllergies.patientId, patientId), isNull(patientAllergies.deletedAt)))
      .orderBy(asc(salts.name));
  }

  listHistory(patientId: string): Promise<Workup['history']> {
    return this.database.executor
      .select({
        id: patientHistory.id,
        type: patientHistory.type,
        condition: patientHistory.condition,
        relation: patientHistory.relation,
      })
      .from(patientHistory)
      .where(and(eq(patientHistory.patientId, patientId), isNull(patientHistory.deletedAt)))
      .orderBy(asc(patientHistory.createdAt));
  }

  async addAllergy(
    patientId: string,
    input: AddAllergyInput,
    authorId: string,
  ): Promise<string | undefined> {
    const [row] = await this.database.executor
      .insert(patientAllergies)
      .values({ ...input, patientId, createdBy: authorId, updatedBy: authorId })
      .onConflictDoNothing()
      .returning({ id: patientAllergies.id });
    return row?.id;
  }

  async addHistory(
    patientId: string,
    input: AddHistoryInput,
    authorId: string,
  ): Promise<string | undefined> {
    const [row] = await this.database.executor
      .insert(patientHistory)
      .values({ ...input, patientId, createdBy: authorId, updatedBy: authorId })
      .onConflictDoNothing()
      .returning({ id: patientHistory.id });
    return row?.id;
  }

  async removeAllergy(patientId: string, id: string, authorId: string): Promise<boolean> {
    const rows = await this.database.executor
      .update(patientAllergies)
      .set(this.deletion(authorId))
      .where(
        and(
          eq(patientAllergies.id, id),
          eq(patientAllergies.patientId, patientId),
          isNull(patientAllergies.deletedAt),
        ),
      )
      .returning({ id: patientAllergies.id });
    return rows.length > 0;
  }

  async removeHistory(patientId: string, id: string, authorId: string): Promise<boolean> {
    const rows = await this.database.executor
      .update(patientHistory)
      .set(this.deletion(authorId))
      .where(
        and(
          eq(patientHistory.id, id),
          eq(patientHistory.patientId, patientId),
          isNull(patientHistory.deletedAt),
        ),
      )
      .returning({ id: patientHistory.id });
    return rows.length > 0;
  }

  async lockPatient(patientId: string): Promise<boolean> {
    const rows = await this.database.executor
      .select({ id: patients.id })
      .from(patients)
      .where(eq(patients.id, patientId))
      .for('update');
    return rows.length > 0;
  }

  async setNoKnownAllergies(patientId: string, value: boolean, authorId: string): Promise<void> {
    await this.database.executor
      .update(patients)
      .set({ noKnownDrugAllergies: value, updatedAt: this.clock.now(), updatedBy: authorId })
      .where(eq(patients.id, patientId));
  }

  private deletion(authorId: string) {
    const now = this.clock.now();
    return { deletedAt: now, updatedAt: now, updatedBy: authorId };
  }
}
