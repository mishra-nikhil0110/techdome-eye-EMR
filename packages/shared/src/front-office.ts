import { z } from 'zod';
import { GENDERS, QUEUE_STAGES } from './enums';

const MAX_AGE_YEARS = 120;
const personName = z.string().trim().min(1, 'Required').max(80);
const instant = z.iso.datetime();

export const registerPatientSchema = z
  .object({
    firstName: personName,
    lastName: personName,
    gender: z.enum(GENDERS, 'Choose a gender'),
    mobile: z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number'),
    dateOfBirth: z.iso.date().optional(),
    ageYears: z.number().int().min(0).max(MAX_AGE_YEARS).optional(),
    allowDuplicate: z.boolean().default(false),
  })
  .refine((input) => (input.dateOfBirth === undefined) !== (input.ageYears === undefined), {
    path: ['dateOfBirth'],
    error: 'Enter the date of birth or the age',
  });

export const patientSchema = z.object({
  id: z.uuid(),
  uhid: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  gender: z.enum(GENDERS),
  dateOfBirth: z.iso.date(),
  isBirthDateEstimated: z.boolean(),
  ageYears: z.number().int(),
  mobile: z.string(),
});

export const registrationResultSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('REGISTERED'), patient: patientSchema }),
  z.object({ status: z.literal('POSSIBLE_DUPLICATE'), matches: z.array(patientSchema) }),
]);

export const patientSearchSchema = z.object({ query: z.string().trim().min(2).max(80) });
export const patientListSchema = z.array(patientSchema);

export const doctorListSchema = z.array(z.object({ id: z.uuid(), displayName: z.string() }));

export const createVisitSchema = z.object({
  patientId: z.uuid('Choose a patient'),
  doctorId: z.uuid('Choose a doctor'),
});

export const visitSchema = z.object({
  id: z.uuid(),
  patientId: z.uuid(),
  doctorName: z.string(),
  visitDate: z.iso.date(),
  stage: z.enum(QUEUE_STAGES),
  signedAt: instant.nullable(),
});

export const createVisitResultSchema = z.object({ visit: visitSchema, isNew: z.boolean() });

export const queueSchema = z.object({
  asOf: instant,
  entries: z.array(
    z.object({
      visitId: z.uuid(),
      patientName: z.string(),
      uhid: z.string(),
      doctorName: z.string(),
      visitDate: z.iso.date(),
      stage: z.enum(QUEUE_STAGES),
      stageEnteredAt: instant,
    }),
  ),
});

const stageSummarySchema = z.object({
  stage: z.enum(QUEUE_STAGES),
  lines: z.array(z.string()),
});

export const overviewSchema = z.object({
  patient: patientSchema,
  visit: visitSchema,
  registeredAt: instant,
  registeredBy: z.string(),
  allergies: z.array(z.string()),
  noKnownDrugAllergies: z.boolean(),
  journey: z.array(
    z.object({ stage: z.enum(QUEUE_STAGES), enteredAt: instant, enteredBy: z.string() }),
  ),
  summaries: z.array(stageSummarySchema),
});

export type RegisterPatientInput = z.infer<typeof registerPatientSchema>;
export type Patient = z.infer<typeof patientSchema>;
export type RegistrationResult = z.infer<typeof registrationResultSchema>;
export type PatientSearch = z.infer<typeof patientSearchSchema>;
export type Doctor = z.infer<typeof doctorListSchema>[number];
export type CreateVisitInput = z.infer<typeof createVisitSchema>;
export type Visit = z.infer<typeof visitSchema>;
export type CreateVisitResult = z.infer<typeof createVisitResultSchema>;
export type Queue = z.infer<typeof queueSchema>;
export type QueueEntry = Queue['entries'][number];
export type StageSummary = z.infer<typeof stageSummarySchema>;
export type Overview = z.infer<typeof overviewSchema>;
