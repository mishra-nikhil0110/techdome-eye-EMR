import { z } from 'zod';
import { isDioptreStep } from './domain';
import { COMPLAINT_SITES, DURATION_UNITS, HISTORY_TYPES, IOP_METHODS, VISION_KINDS } from './enums';
import { patientSchema, visitSchema } from './front-office';

const MAX_LENS_POWER = 999;
const MAX_PRESSURE = 999;
const MAX_MICRONS = 9999;
const MAX_DURATION = 999;

const version = z.number().int().min(0);
const lensPower = z
  .number()
  .min(-MAX_LENS_POWER)
  .max(MAX_LENS_POWER)
  .refine(isDioptreStep, 'Use steps of 0.25')
  .nullable();
const axis = z.number().int().min(-MAX_LENS_POWER).max(MAX_LENS_POWER).nullable();
const pressure = z.number().min(0).max(MAX_PRESSURE).multipleOf(0.1).nullable();
const microns = z.number().int().min(0).max(MAX_MICRONS).nullable();
const acuity = z.string().trim().max(20).nullable();

export const addComplaintSchema = z.object({
  complaintId: z.uuid('Choose a complaint'),
  site: z.enum(COMPLAINT_SITES).optional(),
  duration: z.object({
    value: z.number('Enter a duration').int().min(1, 'Enter a duration').max(MAX_DURATION),
    unit: z.enum(DURATION_UNITS),
  }),
});

export const addHistorySchema = z
  .object({
    type: z.enum(HISTORY_TYPES),
    condition: z.string().trim().min(1, 'Enter a condition').max(80),
    relation: z.string().trim().min(1).max(40).optional(),
  })
  .refine((input) => (input.type === 'FAMILY') === (input.relation !== undefined), {
    path: ['relation'],
    error: 'Family history needs a relation',
  });

export const addAllergySchema = z.object({
  saltId: z.uuid('Choose a salt'),
  reaction: z.string().trim().max(80).optional(),
});

export const noKnownAllergiesSchema = z.object({ value: z.boolean() });

export const visionReadingSchema = z.object({
  kind: z.enum(VISION_KINDS),
  distanceRe: acuity,
  distanceLe: acuity,
  nearRe: acuity,
  nearLe: acuity,
  version,
});

export const eyeRxSchema = z.object({
  sph: lensPower,
  cyl: lensPower,
  axis,
  add: lensPower,
  nearSph: lensPower,
  nearCyl: lensPower,
  nearAxis: axis,
});

export const glassRxSchema = z.object({ re: eyeRxSchema, le: eyeRxSchema, version });

export const addIopSchema = z
  .object({
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a time'),
    method: z.enum(IOP_METHODS),
    re: pressure,
    le: pressure,
    cctRe: microns,
    cctLe: microns,
  })
  .refine((input) => input.re !== null || input.le !== null, {
    path: ['re'],
    error: 'Enter a pressure for at least one eye',
  });

export const savedVersionSchema = z.object({ version: z.number().int() });

export const workupSchema = z.object({
  patient: patientSchema,
  visit: visitSchema,
  noKnownDrugAllergies: z.boolean(),
  allergies: z.array(
    z.object({
      id: z.uuid(),
      saltId: z.uuid(),
      name: z.string(),
      reaction: z.string().nullable(),
    }),
  ),
  history: z.array(
    z.object({
      id: z.uuid(),
      type: z.enum(HISTORY_TYPES),
      condition: z.string(),
      relation: z.string().nullable(),
    }),
  ),
  complaints: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      site: z.enum(COMPLAINT_SITES).nullable(),
      durationValue: z.number(),
      durationUnit: z.enum(DURATION_UNITS),
      startDate: z.iso.date(),
    }),
  ),
  vision: z.array(visionReadingSchema),
  glassRx: glassRxSchema.nullable(),
  iop: z.array(
    z.object({
      id: z.uuid(),
      measuredAt: z.iso.datetime(),
      method: z.enum(IOP_METHODS),
      re: z.number().nullable(),
      le: z.number().nullable(),
      cctRe: z.number().nullable(),
      cctLe: z.number().nullable(),
      correctedRe: z.number().nullable(),
      correctedLe: z.number().nullable(),
    }),
  ),
});

export type AddComplaintInput = z.infer<typeof addComplaintSchema>;
export type AddHistoryInput = z.infer<typeof addHistorySchema>;
export type AddAllergyInput = z.infer<typeof addAllergySchema>;
export type NoKnownAllergiesInput = z.infer<typeof noKnownAllergiesSchema>;
export type VisionReading = z.infer<typeof visionReadingSchema>;
export type EyeRx = z.infer<typeof eyeRxSchema>;
export type GlassRx = z.infer<typeof glassRxSchema>;
export type AddIopInput = z.infer<typeof addIopSchema>;
export type SavedVersion = z.infer<typeof savedVersionSchema>;
export type Workup = z.infer<typeof workupSchema>;
