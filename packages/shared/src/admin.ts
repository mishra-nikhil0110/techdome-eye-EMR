import { z } from 'zod';
import { BED_CATEGORIES, SERVICE_CATEGORIES, SERVICE_TYPES } from './enums';
import {
  clinicalItemSchema,
  medicineItemSchema,
  namedItemSchema,
  serviceItemSchema,
} from './masters';

const MAX_RATE_PAISE = 10_000_000_000;
const MAX_BPS = 10_000;
const MAX_DAYS = 365;
const MAX_SALTS = 10;

const text = (message: string, max: number) => z.string(message).trim().min(1, message).max(max);
const name = text('Enter a name', 120);

const itemFields = { name, eyeRelated: z.boolean(), isActive: z.boolean() };

export const createSaltSchema = z.object({ name });
export const saveComplaintSchema = z.object(itemFields);

export const saveMedicineSchema = z.object({
  ...itemFields,
  saltIds: z
    .array(z.uuid())
    .min(1, 'Add at least one salt')
    .max(MAX_SALTS)
    .refine((ids) => new Set(ids).size === ids.length, { error: 'A salt can be added only once' }),
  defaultDose: text('Enter the dose', 60),
  defaultFrequency: text('Enter how often', 30),
  defaultDays: z.number('Enter the days').int().min(1, 'Enter the days').max(MAX_DAYS),
});

export const saveRatesSchema = z.object({
  maxDiscountBps: z.number().int().min(0).max(MAX_BPS),
  ratesPaise: z.record(
    z.enum(BED_CATEGORIES),
    z.number('Enter a rate').int().min(0).max(MAX_RATE_PAISE),
  ),
});

export const saveServiceSchema = saveRatesSchema.extend({
  ...itemFields,
  code: text('Enter a code', 20),
  department: text('Enter a department', 60),
  category: z.enum(SERVICE_CATEGORIES, 'Choose a category'),
  type: z.enum(SERVICE_TYPES, 'Choose a type'),
  rateEditable: z.boolean(),
});

const isActive = z.boolean();

export const adminComplaintSchema = clinicalItemSchema.extend({ isActive });
export const adminMedicineSchema = medicineItemSchema
  .omit({ salts: true })
  .extend({ isActive, salts: z.array(namedItemSchema) });
export const adminServiceSchema = serviceItemSchema.extend({
  isActive,
  type: z.enum(SERVICE_TYPES),
  rateEditable: z.boolean(),
});

export type SaveComplaintInput = z.infer<typeof saveComplaintSchema>;
export type SaveMedicineInput = z.infer<typeof saveMedicineSchema>;
export type SaveRatesInput = z.infer<typeof saveRatesSchema>;
export type SaveServiceInput = z.infer<typeof saveServiceSchema>;
export type AdminComplaint = z.infer<typeof adminComplaintSchema>;
export type AdminMedicine = z.infer<typeof adminMedicineSchema>;
export type AdminService = z.infer<typeof adminServiceSchema>;
