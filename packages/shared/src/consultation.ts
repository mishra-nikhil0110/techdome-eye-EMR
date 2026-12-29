import { z } from 'zod';
import { DURATION_UNITS, EYES, SURGERY_PRIORITIES } from './enums';

const MAX_DAYS = 365;
const MAX_REVIEW = 365;
const eye = z.enum(EYES).optional();
const shortText = z.string().trim().min(1, 'Required').max(60);
const instant = z.iso.datetime();

export const addDiagnosisSchema = z.object({
  diagnosisId: z.uuid('Choose a diagnosis'),
  eye,
});

export const addMedicineSchema = z.object({
  medicineId: z.uuid('Choose a medicine'),
  eye,
  dose: shortText,
  frequency: shortText,
  days: z.number('Enter the days').int().min(1, 'Enter the days').max(MAX_DAYS),
  replacesId: z.uuid().optional(),
});

export const overrideAllergySchema = z.object({
  reason: z.string().trim().min(3, 'Enter a reason').max(200),
});

export const addOrderSchema = z.object({ serviceId: z.uuid('Choose a service'), eye });

export const surgeryAdviceInputSchema = z.object({
  packageServiceId: z.uuid('Choose a package'),
  eye: z.enum(EYES, 'Choose the eye'),
  priority: z.enum(SURGERY_PRIORITIES),
  counselorNote: z.string().trim().max(500).optional(),
});

export const reviewInputSchema = z.object({
  value: z.number('Enter a number').int().min(1, 'Enter a number').max(MAX_REVIEW),
  unit: z.enum(DURATION_UNITS),
});

export const consultationSchema = z.object({
  diagnoses: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      icdCode: z.string(),
      eye: z.enum(EYES).nullable(),
      isPrimary: z.boolean(),
    }),
  ),
  medicines: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      eye: z.enum(EYES).nullable(),
      dose: z.string(),
      frequency: z.string(),
      days: z.number(),
      clashingSalts: z.array(z.string()),
      overrideReason: z.string().nullable(),
      isBlocking: z.boolean(),
    }),
  ),
  orders: z.array(z.object({ id: z.uuid(), name: z.string(), eye: z.enum(EYES).nullable() })),
  surgeryAdvice: z
    .object({
      packageServiceId: z.uuid(),
      packageName: z.string(),
      eye: z.enum(EYES),
      priority: z.enum(SURGERY_PRIORITIES),
      counselorNote: z.string().nullable(),
      advisedBy: z.string(),
    })
    .nullable(),
  review: reviewInputSchema.extend({ date: z.iso.date() }),
  signature: z.object({ signedAt: instant, signedBy: z.string() }).nullable(),
});

export type AddDiagnosisInput = z.infer<typeof addDiagnosisSchema>;
export type AddMedicineInput = z.infer<typeof addMedicineSchema>;
export type OverrideAllergyInput = z.infer<typeof overrideAllergySchema>;
export type AddOrderInput = z.infer<typeof addOrderSchema>;
export type SurgeryAdviceInput = z.infer<typeof surgeryAdviceInputSchema>;
export type ReviewInput = z.infer<typeof reviewInputSchema>;
export type Consultation = z.infer<typeof consultationSchema>;
