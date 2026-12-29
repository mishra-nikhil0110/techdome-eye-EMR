import { z } from 'zod';
import { HISTORY_TYPES } from './enums';

export const masterSearchSchema = z.object({ q: z.string().trim().max(80).default('') });
export const historySearchSchema = masterSearchSchema.extend({ type: z.enum(HISTORY_TYPES) });

export const clinicalItemSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  eyeRelated: z.boolean(),
  isDefault: z.boolean(),
});

export const namedItemSchema = z.object({ id: z.uuid(), name: z.string() });

export type MasterSearch = z.infer<typeof masterSearchSchema>;
export type HistorySearch = z.infer<typeof historySearchSchema>;
export type ClinicalItem = z.infer<typeof clinicalItemSchema>;
export type NamedItem = z.infer<typeof namedItemSchema>;
