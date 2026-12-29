import { HISTORY_TYPES, ROLES, SERVICE_CATEGORIES, SERVICE_TYPES } from '@eye-emr/shared';
import { z } from 'zod';

const name = z.string().trim().min(1);
const isoDate = z.iso.date();
const wallTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const rupees = z.number().int().nonnegative();
const masterItem = z.object({
  name,
  eyeRelated: z.boolean(),
  isDefault: z.boolean().default(false),
});

export const seedSchema = z.object({
  users: z.array(z.object({ username: name, displayName: name, role: z.enum(ROLES) })),
  salts: z.array(name),
  complaints: z.array(masterItem),
  diagnoses: z.array(masterItem.extend({ icdCode: name })),
  historyConditions: z.array(z.object({ type: z.enum(HISTORY_TYPES), name })),
  medicines: z.array(
    masterItem.extend({
      salts: z.array(name).min(1),
      defaultDose: name,
      defaultFrequency: name,
      defaultDays: z.number().int().positive(),
    }),
  ),
  services: z.array(
    masterItem.extend({
      code: name,
      department: name,
      category: z.enum(SERVICE_CATEGORIES),
      type: z.enum(SERVICE_TYPES),
      maxDiscountPct: z.number().min(0).max(100),
      ratesInRupees: z.object({
        GENERAL: rupees,
        TWIN: rupees,
        PRIVATE: rupees,
        DELUXE: rupees,
      }),
    }),
  ),
  holidays: z.array(z.object({ day: isoDate, name })),
  theatres: z.array(name),
  slotTimes: z.array(wallTime),
});

export type SeedData = z.infer<typeof seedSchema>;
