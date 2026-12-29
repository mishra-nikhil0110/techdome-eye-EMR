import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgSequence,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { authorship, normalized, primaryId, softDelete, version } from './columns';
import { durationUnitEnum, genderEnum, historyTypeEnum, queueStageEnum } from './enums';
import { users } from './identity';
import { salts } from './masters';

export const uhidSequence = pgSequence('uhid_sequence', { startWith: 100001 });

export const patients = pgTable(
  'patients',
  {
    id: primaryId(),
    uhid: text()
      .notNull()
      .unique()
      .default(sql`nextval('uhid_sequence')::text`),
    firstName: text().notNull(),
    lastName: text().notNull(),
    gender: genderEnum().notNull(),
    dateOfBirth: date().notNull(),
    isBirthDateEstimated: boolean().notNull().default(false),
    mobile: text().notNull(),
    noKnownDrugAllergies: boolean().notNull().default(false),
    ...version(),
    ...authorship(),
  },
  (table) => [
    index('patients_mobile_index').on(table.mobile),
    check('patients_mobile_format', sql`${table.mobile} ~ '^[0-9]{10}$'`),
  ],
);

const patientId = () =>
  uuid()
    .notNull()
    .references(() => patients.id);

export const patientHistory = pgTable(
  'patient_history',
  {
    id: primaryId(),
    patientId: patientId(),
    type: historyTypeEnum().notNull(),
    condition: text().notNull(),
    relation: text(),
    ...authorship(),
    ...softDelete(),
  },
  (table) => [
    uniqueIndex('patient_history_unique')
      .on(
        table.patientId,
        table.type,
        normalized(table.condition),
        sql`coalesce(${table.relation}, '')`,
      )
      .where(sql`${table.deletedAt} is null`),
    check(
      'patient_history_family_relation',
      sql`(${table.type} = 'FAMILY') = (${table.relation} is not null)`,
    ),
  ],
);

export const patientAllergies = pgTable(
  'patient_allergies',
  {
    id: primaryId(),
    patientId: patientId(),
    saltId: uuid()
      .notNull()
      .references(() => salts.id),
    reaction: text(),
    ...authorship(),
    ...softDelete(),
  },
  (table) => [
    uniqueIndex('patient_allergies_unique')
      .on(table.patientId, table.saltId)
      .where(sql`${table.deletedAt} is null`),
  ],
);

export const visits = pgTable(
  'visits',
  {
    id: primaryId(),
    patientId: patientId(),
    doctorId: uuid()
      .notNull()
      .references(() => users.id),
    visitDate: date().notNull(),
    stage: queueStageEnum().notNull().default('OPTOM'),
    signedAt: timestamp({ withTimezone: true }),
    signedBy: uuid().references(() => users.id),
    reviewValue: integer(),
    reviewUnit: durationUnitEnum(),
    reviewDate: date(),
    ...version(),
    ...authorship(),
  },
  (table) => [
    unique('visits_patient_day_unique').on(table.patientId, table.visitDate),
    index('visits_queue_index').on(table.visitDate, table.stage),
    check(
      'visits_signed_matches_stage',
      sql`(${table.stage} in ('OPTOM', 'DOCTOR')) = (${table.signedAt} is null)`,
    ),
    check(
      'visits_signature_complete',
      sql`(${table.signedAt} is null) = (${table.signedBy} is null)`,
    ),
  ],
);

export const visitStageEvents = pgTable(
  'visit_stage_events',
  {
    id: primaryId(),
    visitId: uuid()
      .notNull()
      .references(() => visits.id),
    stage: queueStageEnum().notNull(),
    enteredAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    enteredBy: uuid()
      .notNull()
      .references(() => users.id),
  },
  (table) => [index('visit_stage_events_visit_index').on(table.visitId, table.enteredAt)],
);
