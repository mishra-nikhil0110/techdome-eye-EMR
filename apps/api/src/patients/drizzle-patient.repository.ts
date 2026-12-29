import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { DatabaseContext } from '../database/database-context';
import { patientAllergies, patients, salts } from '../database/schema';
import type {
  PatientAlerts,
  PatientDetails,
  PatientRecord,
  PatientRepository,
} from './patient.repository';

export const PATIENT_COLUMNS = {
  id: patients.id,
  uhid: patients.uhid,
  firstName: patients.firstName,
  lastName: patients.lastName,
  gender: patients.gender,
  dateOfBirth: patients.dateOfBirth,
  isBirthDateEstimated: patients.isBirthDateEstimated,
  mobile: patients.mobile,
};

@Injectable()
export class DrizzlePatientRepository implements PatientRepository {
  constructor(@Inject(DatabaseContext) private readonly database: DatabaseContext) {}

  async create(details: PatientDetails, authorId: string): Promise<PatientRecord> {
    const [patient] = await this.database.executor
      .insert(patients)
      .values({ ...details, createdBy: authorId, updatedBy: authorId })
      .returning(PATIENT_COLUMNS);
    if (!patient) {
      throw new Error('The patient was not created');
    }
    return patient;
  }

  async findById(id: string): Promise<PatientRecord | undefined> {
    const [patient] = await this.database.executor
      .select(PATIENT_COLUMNS)
      .from(patients)
      .where(eq(patients.id, id));
    return patient;
  }

  findLikelyDuplicates(mobile: string, firstName: string): Promise<PatientRecord[]> {
    return this.database.executor
      .select(PATIENT_COLUMNS)
      .from(patients)
      .where(
        and(
          eq(patients.mobile, mobile),
          sql`lower(${patients.firstName}) = ${firstName.toLowerCase()}`,
        ),
      )
      .orderBy(asc(patients.createdAt));
  }

  search(query: string, limit: number): Promise<PatientRecord[]> {
    const literalQuery = query.replaceAll(/[\\%_]/g, String.raw`\$&`);
    const pattern = `%${literalQuery}%`;
    const fullName = sql<string>`${patients.firstName} || ' ' || ${patients.lastName}`;
    return this.database.executor
      .select(PATIENT_COLUMNS)
      .from(patients)
      .where(
        or(
          ilike(fullName, pattern),
          ilike(patients.uhid, pattern),
          ilike(patients.mobile, pattern),
        ),
      )
      .orderBy(asc(patients.firstName), asc(patients.lastName), asc(patients.uhid))
      .limit(limit);
  }

  async findAlerts(id: string): Promise<PatientAlerts> {
    const [patient] = await this.database.executor
      .select({ noKnownDrugAllergies: patients.noKnownDrugAllergies })
      .from(patients)
      .where(eq(patients.id, id));
    const allergies = await this.database.executor
      .select({ name: salts.name })
      .from(patientAllergies)
      .innerJoin(salts, eq(salts.id, patientAllergies.saltId))
      .where(and(eq(patientAllergies.patientId, id), isNull(patientAllergies.deletedAt)))
      .orderBy(asc(salts.name));
    return {
      allergies: allergies.map((allergy) => allergy.name),
      noKnownDrugAllergies: patient?.noKnownDrugAllergies ?? false,
    };
  }
}
