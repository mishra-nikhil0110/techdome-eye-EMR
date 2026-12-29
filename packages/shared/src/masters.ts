import { z } from 'zod';
import { BED_CATEGORIES, HISTORY_TYPES, SERVICE_CATEGORIES } from './enums';

export const masterSearchSchema = z.object({ q: z.string().trim().max(80).default('') });
export const historySearchSchema = masterSearchSchema.extend({ type: z.enum(HISTORY_TYPES) });

export const serviceSearchSchema = masterSearchSchema.extend({
  category: z.enum(SERVICE_CATEGORIES).optional(),
});

export const clinicalItemSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  eyeRelated: z.boolean(),
  isDefault: z.boolean(),
});

export const diagnosisItemSchema = clinicalItemSchema.extend({ icdCode: z.string() });

export const medicineItemSchema = clinicalItemSchema.extend({
  defaultDose: z.string(),
  defaultFrequency: z.string(),
  defaultDays: z.number(),
  salts: z.array(z.string()),
});

export const serviceItemSchema = clinicalItemSchema.extend({
  code: z.string(),
  department: z.string(),
  category: z.enum(SERVICE_CATEGORIES),
  maxDiscountBps: z.number(),
  ratesPaise: z.record(z.enum(BED_CATEGORIES), z.number()),
});

export const namedItemSchema = z.object({ id: z.uuid(), name: z.string() });

export type MasterSearch = z.infer<typeof masterSearchSchema>;
export type HistorySearch = z.infer<typeof historySearchSchema>;
export type ClinicalItem = z.infer<typeof clinicalItemSchema>;
export type ServiceSearch = z.infer<typeof serviceSearchSchema>;
export type DiagnosisItem = z.infer<typeof diagnosisItemSchema>;
export type MedicineItem = z.infer<typeof medicineItemSchema>;
export type ServiceItem = z.infer<typeof serviceItemSchema>;
export type NamedItem = z.infer<typeof namedItemSchema>;
