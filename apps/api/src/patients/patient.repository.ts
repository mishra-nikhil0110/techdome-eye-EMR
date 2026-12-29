import type { Patient } from '@eye-emr/shared';

export const PATIENT_REPOSITORY = Symbol('PATIENT_REPOSITORY');

export type PatientRecord = Omit<Patient, 'ageYears'>;
export type PatientDetails = Omit<PatientRecord, 'id' | 'uhid'>;

export interface PatientAlerts {
  readonly allergies: string[];
  readonly noKnownDrugAllergies: boolean;
}

export interface PatientRepository {
  create(details: PatientDetails, authorId: string): Promise<PatientRecord>;
  findById(id: string): Promise<PatientRecord | undefined>;
  findLikelyDuplicates(mobile: string, firstName: string): Promise<PatientRecord[]>;
  search(query: string, limit: number): Promise<PatientRecord[]>;
  findAlerts(id: string): Promise<PatientAlerts>;
}
