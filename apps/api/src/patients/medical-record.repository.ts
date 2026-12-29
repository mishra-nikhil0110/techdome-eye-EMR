import type { AddAllergyInput, AddHistoryInput, Workup } from '@eye-emr/shared';

export const MEDICAL_RECORD_REPOSITORY = Symbol('MEDICAL_RECORD_REPOSITORY');

export interface MedicalRecordRepository {
  listAllergies(patientId: string): Promise<Workup['allergies']>;
  listHistory(patientId: string): Promise<Workup['history']>;
  addAllergy(
    patientId: string,
    input: AddAllergyInput,
    authorId: string,
  ): Promise<string | undefined>;
  addHistory(
    patientId: string,
    input: AddHistoryInput,
    authorId: string,
  ): Promise<string | undefined>;
  removeAllergy(patientId: string, id: string, authorId: string): Promise<boolean>;
  removeHistory(patientId: string, id: string, authorId: string): Promise<boolean>;
  lockPatient(patientId: string): Promise<boolean>;
  setNoKnownAllergies(patientId: string, value: boolean, authorId: string): Promise<void>;
}
