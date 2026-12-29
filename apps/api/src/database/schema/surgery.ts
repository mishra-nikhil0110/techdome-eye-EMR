import { sql } from 'drizzle-orm';
import {
  check,
  date,
  foreignKey,
  integer,
  pgTable,
  text,
  time,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { surgeryAdvices } from './clinical';
import { authorship, primaryId, version } from './columns';
import { anaesthesiaEnum, bedCategoryEnum, bookingStatusEnum, eyeEnum } from './enums';
import { users } from './identity';
import { otSlots, services } from './masters';

export const surgeryBookings = pgTable(
  'surgery_bookings',
  {
    id: primaryId(),
    adviceId: uuid()
      .notNull()
      .references(() => surgeryAdvices.id),
    packageServiceId: uuid()
      .notNull()
      .references(() => services.id),
    status: bookingStatusEnum().notNull(),
    surgeonId: uuid().references(() => users.id),
    surgeryDate: date(),
    theatre: text(),
    slotStart: time({ precision: 0 }),
    operationType: text(),
    anaesthesia: anaesthesiaEnum(),
    eye: eyeEnum().notNull(),
    bedCategory: bedCategoryEnum(),
    payor: text(),
    discountBps: integer().notNull().default(0),
    followUpDate: date(),
    statusReason: text(),
    ...version(),
    ...authorship(),
  },
  (table) => [
    foreignKey({
      name: 'surgery_bookings_slot_fk',
      columns: [table.theatre, table.slotStart],
      foreignColumns: [otSlots.theatre, otSlots.startTime],
    }),
    uniqueIndex('surgery_bookings_slot_unique')
      .on(table.theatre, table.surgeryDate, table.slotStart)
      .where(sql`${table.status} = 'CONFIRMED'`),
    uniqueIndex('surgery_bookings_live_advice_unique')
      .on(table.adviceId)
      .where(sql`${table.status} <> 'CANCELLED'`),
    check(
      'surgery_bookings_confirmed_complete',
      sql`${table.status} <> 'CONFIRMED' or num_nulls(${table.surgeonId}, ${table.surgeryDate}, ${table.theatre}, ${table.slotStart}, ${table.operationType}, ${table.anaesthesia}, ${table.bedCategory}, ${table.payor}) = 0`,
    ),
    check(
      'surgery_bookings_pending_follow_up',
      sql`${table.status} <> 'PENDING' or ${table.followUpDate} is not null`,
    ),
    check(
      'surgery_bookings_reason_given',
      sql`${table.status} not in ('POSTPONED', 'CANCELLED') or ${table.statusReason} is not null`,
    ),
    check('surgery_bookings_discount_range', sql`${table.discountBps} between 0 and 10000`),
  ],
);

export const bookingServices = pgTable(
  'booking_services',
  {
    id: primaryId(),
    bookingId: uuid()
      .notNull()
      .references(() => surgeryBookings.id),
    serviceId: uuid()
      .notNull()
      .references(() => services.id),
    eye: eyeEnum(),
    discountBps: integer().notNull().default(0),
  },
  (table) => [unique('booking_services_unique').on(table.bookingId, table.serviceId)],
);
