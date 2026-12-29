import {
  createVisitResultSchema,
  doctorListSchema,
  patientListSchema,
  registrationResultSchema,
} from '@eye-emr/shared';
import type {
  CreateVisitInput,
  CreateVisitResult,
  Doctor,
  Patient,
  RegisterPatientInput,
  RegistrationResult,
} from '@eye-emr/shared';
import { requestJson } from '@/lib/api-client';

export const registerPatient = (input: RegisterPatientInput): Promise<RegistrationResult> =>
  requestJson('/patients', registrationResultSchema, { method: 'POST', body: input });

export const searchPatients = (query: string, signal: AbortSignal): Promise<Patient[]> =>
  requestJson('/patients/search', patientListSchema, { method: 'POST', body: { query }, signal });

export const createVisit = (input: CreateVisitInput): Promise<CreateVisitResult> =>
  requestJson('/visits', createVisitResultSchema, { method: 'POST', body: input });

export const fetchDoctors = ({ signal }: { signal: AbortSignal }): Promise<Doctor[]> =>
  requestJson('/doctors', doctorListSchema, { signal });
