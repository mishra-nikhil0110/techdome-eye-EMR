import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  integer,
  pgTable,
  primaryKey,
  text,
  time,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { masterItem, normalized, paise, primaryId } from './columns';
import { bedCategoryEnum, historyTypeEnum, serviceCategoryEnum, serviceTypeEnum } from './enums';

export const salts = pgTable('salts', { id: primaryId(), name: text().notNull() }, (table) => [
  uniqueIndex('salts_name_unique').on(normalized(table.name)),
]);

export const complaints = pgTable('complaints', masterItem(), (table) => [
  uniqueIndex('complaints_name_unique').on(normalized(table.name)),
]);

export const diagnoses = pgTable(
  'diagnoses',
  { ...masterItem(), icdCode: text().notNull() },
  (table) => [
    uniqueIndex('diagnoses_name_unique').on(normalized(table.name)),
    uniqueIndex('diagnoses_icd_code_unique').on(normalized(table.icdCode)),
  ],
);

export const historyConditions = pgTable(
  'history_conditions',
  { id: primaryId(), type: historyTypeEnum().notNull(), name: text().notNull() },
  (table) => [uniqueIndex('history_conditions_unique').on(table.type, normalized(table.name))],
);

export const medicines = pgTable(
  'medicines',
  {
    ...masterItem(),
    defaultDose: text().notNull(),
    defaultFrequency: text().notNull(),
    defaultDays: integer().notNull(),
  },
  (table) => [
    uniqueIndex('medicines_name_unique').on(normalized(table.name)),
    check('medicines_default_days_positive', sql`${table.defaultDays} > 0`),
  ],
);

export const medicineSalts = pgTable(
  'medicine_salts',
  {
    medicineId: uuid()
      .notNull()
      .references(() => medicines.id),
    saltId: uuid()
      .notNull()
      .references(() => salts.id),
  },
  (table) => [primaryKey({ columns: [table.medicineId, table.saltId] })],
);

export const services = pgTable(
  'services',
  {
    ...masterItem(),
    code: text().notNull(),
    department: text().notNull(),
    category: serviceCategoryEnum().notNull(),
    type: serviceTypeEnum().notNull(),
    rateEditable: boolean().notNull().default(false),
    maxDiscountBps: integer().notNull().default(0),
  },
  (table) => [
    uniqueIndex('services_code_unique').on(normalized(table.code)),
    uniqueIndex('services_name_unique').on(normalized(table.name)),
    check('services_max_discount_range', sql`${table.maxDiscountBps} between 0 and 10000`),
  ],
);

export const rateListItems = pgTable(
  'rate_list_items',
  {
    serviceId: uuid()
      .notNull()
      .references(() => services.id),
    bedCategory: bedCategoryEnum().notNull(),
    ratePaise: paise().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.serviceId, table.bedCategory] }),
    check('rate_list_items_rate_not_negative', sql`${table.ratePaise} >= 0`),
  ],
);

export const holidays = pgTable('holidays', { day: date().primaryKey(), name: text().notNull() });

export const otSlots = pgTable(
  'ot_slots',
  { theatre: text().notNull(), startTime: time({ precision: 0 }).notNull() },
  (table) => [primaryKey({ columns: [table.theatre, table.startTime] })],
);
