import { z } from 'zod';
import { BED_CATEGORIES, BILL_STATUSES, EYES, PAY_MODES } from './enums';
import { patientSchema, visitSchema } from './front-office';

const MAX_PAISE = 10_000_000_000;
const MAX_BPS = 10_000;
const MAX_LINES = 50;
const MAX_PAYMENTS = 10;
const MAX_QUANTITY = 99;
const amountPaise = z.number('Enter an amount').int().min(1, 'Enter an amount').max(MAX_PAISE);
const reference = z.string().trim().max(60);
const version = z.number().int().min(1);
const instant = z.iso.datetime();

export const createReceiptSchema = z.object({
  patientId: z.uuid('Choose a patient'),
  amountPaise,
  payMode: z.enum(PAY_MODES, 'Choose how it was paid'),
  reference: reference.optional(),
});

export const receiptSchema = z.object({
  id: z.uuid(),
  number: z.string(),
  amountPaise: z.number(),
  availablePaise: z.number(),
  payMode: z.enum(PAY_MODES),
  createdAt: instant,
});

export const createBillSchema = z.object({
  visitId: z.uuid(),
  bedCategory: z.enum(BED_CATEGORIES).optional(),
});

const hasUniqueServices = (lines: readonly { readonly serviceId: string }[]): boolean =>
  new Set(lines.map((line) => line.serviceId)).size === lines.length;

export const updateBillSchema = z.object({
  bedCategory: z.enum(BED_CATEGORIES),
  autoAdjustAdvance: z.boolean(),
  lines: z
    .array(
      z.object({
        serviceId: z.uuid(),
        eye: z.enum(EYES).optional(),
        quantity: z.number().int().min(1).max(MAX_QUANTITY),
        discountBps: z.number().int().min(0).max(MAX_BPS),
      }),
    )
    .max(MAX_LINES)
    .refine(hasUniqueServices, { error: 'A service can be added only once' }),
  payments: z
    .array(z.object({ payMode: z.enum(PAY_MODES), amountPaise, reference: reference.optional() }))
    .max(MAX_PAYMENTS)
    .refine((rows) => rows.filter((row) => row.payMode === 'CARD').length <= 1, {
      error: 'Only one card payment is allowed',
    }),
  version,
});

export const saveBillSchema = z.object({ version: version.optional() }).default({});

export const billSchema = z.object({
  id: z.uuid(),
  visitId: z.uuid(),
  number: z.string().nullable(),
  status: z.enum(BILL_STATUSES),
  bedCategory: z.enum(BED_CATEGORIES),
  autoAdjustAdvance: z.boolean(),
  lines: z.array(
    z.object({
      serviceId: z.uuid(),
      serviceCode: z.string(),
      serviceName: z.string(),
      eye: z.enum(EYES).nullable(),
      quantity: z.number(),
      ratePaise: z.number(),
      maxDiscountBps: z.number(),
      discountBps: z.number(),
      netPaise: z.number(),
      needsApproval: z.boolean(),
      source: z.enum(['ORDER', 'PACKAGE']).nullable(),
    }),
  ),
  payments: z.array(
    z.object({
      payMode: z.enum(PAY_MODES),
      amountPaise: z.number(),
      reference: z.string().nullable(),
    }),
  ),
  netPaise: z.number(),
  adjustedPaise: z.number(),
  payablePaise: z.number(),
  depositedPaise: z.number(),
  needsApproval: z.boolean(),
  savedAt: instant.nullable(),
  version: z.number(),
});

export const pullResultSchema = z.object({ bill: billSchema, addedCount: z.number() });

export const visitBillingSchema = z.object({
  patient: patientSchema,
  visit: visitSchema,
  depositedPaise: z.number(),
  receipts: z.array(receiptSchema),
  bills: z.array(
    z.object({
      id: z.uuid(),
      number: z.string().nullable(),
      status: z.enum(BILL_STATUSES),
      netPaise: z.number(),
    }),
  ),
  toBill: z.array(z.string()),
});

export const visitListSchema = z.array(visitSchema);

export type CreateReceiptInput = z.infer<typeof createReceiptSchema>;
export type Receipt = z.infer<typeof receiptSchema>;
export type CreateBillInput = z.infer<typeof createBillSchema>;
export type UpdateBillInput = z.infer<typeof updateBillSchema>;
export type SaveBillInput = z.infer<typeof saveBillSchema>;
export type Bill = z.infer<typeof billSchema>;
export type BillLine = Bill['lines'][number];
export type PullResult = z.infer<typeof pullResultSchema>;
export type VisitBilling = z.infer<typeof visitBillingSchema>;
