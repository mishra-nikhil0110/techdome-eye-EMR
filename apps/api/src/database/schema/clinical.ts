import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { authorship, primaryId, softDelete, version } from './columns';
import {
  complaintSiteEnum,
  durationUnitEnum,
  eyeEnum,
  iopMethodEnum,
  surgeryPriorityEnum,
  visionKindEnum,
} from './enums';
import { complaints, diagnoses, medicines, services } from './masters';
import { visits } from './patients';

const visitId = () =>
  uuid()
    .notNull()
    .references(() => visits.id);
const dioptre = () => numeric({ precision: 6, scale: 2, mode: 'number' });
const pressure = () => numeric({ precision: 5, scale: 1, mode: 'number' });

export const visitComplaints = pgTable(
  'visit_complaints',
  {
    id: primaryId(),
    visitId: visitId(),
    complaintId: uuid()
      .notNull()
      .references(() => complaints.id),
    site: complaintSiteEnum(),
    durationValue: integer().notNull(),
    durationUnit: durationUnitEnum().notNull(),
    startDate: date().notNull(),
    ...version(),
    ...authorship(),
    ...softDelete(),
  },
  (table) => [
    uniqueIndex('visit_complaints_unique')
      .on(table.visitId, table.complaintId)
      .where(sql`${table.deletedAt} is null`),
    check('visit_complaints_duration_not_negative', sql`${table.durationValue} >= 0`),
  ],
);

export const visionReadings = pgTable(
  'vision_readings',
  {
    id: primaryId(),
    visitId: visitId(),
    kind: visionKindEnum().notNull(),
    distanceRe: text(),
    distanceLe: text(),
    nearRe: text(),
    nearLe: text(),
    ...version(),
    ...authorship(),
  },
  (table) => [unique('vision_readings_unique').on(table.visitId, table.kind)],
);

export const glassPrescriptions = pgTable('glass_prescriptions', {
  id: primaryId(),
  visitId: visitId().unique(),
  reSph: dioptre(),
  reCyl: dioptre(),
  reAxis: integer(),
  reAdd: dioptre(),
  reNearSphOverride: dioptre(),
  reNearCylOverride: dioptre(),
  reNearAxisOverride: integer(),
  leSph: dioptre(),
  leCyl: dioptre(),
  leAxis: integer(),
  leAdd: dioptre(),
  leNearSphOverride: dioptre(),
  leNearCylOverride: dioptre(),
  leNearAxisOverride: integer(),
  ...version(),
  ...authorship(),
});

export const iopReadings = pgTable('iop_readings', {
  id: primaryId(),
  visitId: visitId(),
  measuredAt: timestamp({ withTimezone: true }).notNull(),
  method: iopMethodEnum().notNull(),
  re: pressure(),
  le: pressure(),
  cctRe: integer(),
  cctLe: integer(),
  ...version(),
  ...authorship(),
  ...softDelete(),
});

export const visitDiagnoses = pgTable(
  'visit_diagnoses',
  {
    id: primaryId(),
    visitId: visitId(),
    diagnosisId: uuid()
      .notNull()
      .references(() => diagnoses.id),
    eye: eyeEnum(),
    isPrimary: boolean().notNull(),
    ...version(),
    ...authorship(),
    ...softDelete(),
  },
  (table) => [
    uniqueIndex('visit_diagnoses_unique')
      .on(table.visitId, table.diagnosisId)
      .where(sql`${table.deletedAt} is null`),
    uniqueIndex('visit_diagnoses_primary_unique')
      .on(table.visitId)
      .where(sql`${table.isPrimary} and ${table.deletedAt} is null`),
  ],
);

export const visitMedicines = pgTable(
  'visit_medicines',
  {
    id: primaryId(),
    visitId: visitId(),
    medicineId: uuid()
      .notNull()
      .references(() => medicines.id),
    eye: eyeEnum(),
    dose: text().notNull(),
    frequency: text().notNull(),
    days: integer().notNull(),
    allergyOverrideReason: text(),
    ...version(),
    ...authorship(),
    ...softDelete(),
  },
  (table) => [
    uniqueIndex('visit_medicines_unique')
      .on(table.visitId, table.medicineId)
      .where(sql`${table.deletedAt} is null`),
    check('visit_medicines_days_positive', sql`${table.days} > 0`),
  ],
);

export const investigationOrders = pgTable(
  'investigation_orders',
  {
    id: primaryId(),
    visitId: visitId(),
    serviceId: uuid()
      .notNull()
      .references(() => services.id),
    eye: eyeEnum(),
    ...authorship(),
    ...softDelete(),
  },
  (table) => [
    uniqueIndex('investigation_orders_unique')
      .on(table.visitId, table.serviceId)
      .where(sql`${table.deletedAt} is null`),
  ],
);

export const surgeryAdvices = pgTable(
  'surgery_advices',
  {
    id: primaryId(),
    visitId: visitId(),
    packageServiceId: uuid()
      .notNull()
      .references(() => services.id),
    eye: eyeEnum().notNull(),
    priority: surgeryPriorityEnum().notNull(),
    counselorNote: text(),
    ...version(),
    ...authorship(),
    ...softDelete(),
  },
  (table) => [
    uniqueIndex('surgery_advices_visit_unique')
      .on(table.visitId)
      .where(sql`${table.deletedAt} is null`),
  ],
);
