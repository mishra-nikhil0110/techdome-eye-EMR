import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { investigationOrders } from './clinical';
import { authorship, paise, primaryId, softDelete, version } from './columns';
import { bedCategoryEnum, billStatusEnum, eyeEnum, payModeEnum } from './enums';
import { users } from './identity';
import { services } from './masters';
import { patients, visits } from './patients';
import { surgeryBookings } from './surgery';

export const seriesCounters = pgTable(
  'series_counters',
  { series: text().notNull(), financialYear: text().notNull(), lastValue: integer().notNull() },
  (table) => [primaryKey({ columns: [table.series, table.financialYear] })],
);

export const advanceReceipts = pgTable(
  'advance_receipts',
  {
    id: primaryId(),
    number: text().notNull().unique(),
    patientId: uuid()
      .notNull()
      .references(() => patients.id),
    amountPaise: paise().notNull(),
    availablePaise: paise().notNull(),
    payMode: payModeEnum().notNull(),
    reference: text(),
    ...authorship(),
  },
  (table) => [
    index('advance_receipts_patient_index').on(table.patientId),
    check('advance_receipts_amount_positive', sql`${table.amountPaise} > 0`),
    check(
      'advance_receipts_available_range',
      sql`${table.availablePaise} between 0 and ${table.amountPaise}`,
    ),
  ],
);

export const bills = pgTable(
  'bills',
  {
    id: primaryId(),
    number: text().unique(),
    status: billStatusEnum().notNull().default('DRAFT'),
    patientId: uuid()
      .notNull()
      .references(() => patients.id),
    visitId: uuid()
      .notNull()
      .references(() => visits.id),
    doctorId: uuid()
      .notNull()
      .references(() => users.id),
    bedCategory: bedCategoryEnum().notNull(),
    autoAdjustAdvance: boolean().notNull().default(false),
    netPaise: paise().notNull().default(0),
    adjustedPaise: paise().notNull().default(0),
    payablePaise: paise().notNull().default(0),
    savedAt: timestamp({ withTimezone: true }),
    savedBy: uuid().references(() => users.id),
    ...version(),
    ...authorship(),
    ...softDelete(),
  },
  (table) => [
    index('bills_visit_index').on(table.visitId),
    index('bills_patient_index').on(table.patientId),
    check('bills_number_when_saved', sql`(${table.status} = 'DRAFT') = (${table.number} is null)`),
    check('bills_adjusted_range', sql`${table.adjustedPaise} between 0 and ${table.netPaise}`),
    check(
      'bills_payable_matches',
      sql`${table.payablePaise} = ${table.netPaise} - ${table.adjustedPaise}`,
    ),
  ],
);

const billId = () =>
  uuid()
    .notNull()
    .references(() => bills.id);

export const billLines = pgTable(
  'bill_lines',
  {
    id: primaryId(),
    billId: billId(),
    serviceId: uuid()
      .notNull()
      .references(() => services.id),
    serviceCode: text().notNull(),
    serviceName: text().notNull(),
    eye: eyeEnum(),
    quantity: integer().notNull().default(1),
    ratePaise: paise().notNull(),
    maxDiscountBps: integer().notNull(),
    discountBps: integer().notNull().default(0),
    discountPaise: paise().notNull().default(0),
    netPaise: paise().notNull(),
    sourceOrderId: uuid().references(() => investigationOrders.id),
    sourceBookingId: uuid().references(() => surgeryBookings.id),
    ...authorship(),
    ...softDelete(),
  },
  (table) => [
    uniqueIndex('bill_lines_service_unique')
      .on(table.billId, table.serviceId)
      .where(sql`${table.deletedAt} is null`),
    uniqueIndex('bill_lines_order_unique')
      .on(table.sourceOrderId)
      .where(sql`${table.deletedAt} is null`),
    uniqueIndex('bill_lines_booking_unique')
      .on(table.sourceBookingId, table.serviceId)
      .where(sql`${table.deletedAt} is null`),
    check('bill_lines_quantity_positive', sql`${table.quantity} > 0`),
    check('bill_lines_discount_range', sql`${table.discountBps} between 0 and 10000`),
    check(
      'bill_lines_net_matches',
      sql`${table.netPaise} >= 0 and ${table.netPaise} = ${table.ratePaise} * ${table.quantity} - ${table.discountPaise}`,
    ),
  ],
);

export const billPayments = pgTable(
  'bill_payments',
  {
    id: primaryId(),
    billId: billId(),
    payMode: payModeEnum().notNull(),
    amountPaise: paise().notNull(),
    reference: text(),
    ...authorship(),
    ...softDelete(),
  },
  (table) => [
    index('bill_payments_bill_index').on(table.billId),
    uniqueIndex('bill_payments_single_card')
      .on(table.billId)
      .where(sql`${table.payMode} = 'CARD' and ${table.deletedAt} is null`),
    check('bill_payments_amount_positive', sql`${table.amountPaise} > 0`),
  ],
);

export const receiptAdjustments = pgTable(
  'receipt_adjustments',
  {
    receiptId: uuid()
      .notNull()
      .references(() => advanceReceipts.id),
    billId: billId(),
    amountPaise: paise().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.receiptId, table.billId] }),
    check('receipt_adjustments_amount_positive', sql`${table.amountPaise} > 0`),
  ],
);
