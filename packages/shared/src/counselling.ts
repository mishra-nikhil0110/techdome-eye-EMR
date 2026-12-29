import { z } from 'zod';
import {
  ANAESTHESIA_TYPES,
  BED_CATEGORIES,
  BOOKING_STATUSES,
  EYES,
  OPERATION_TYPES,
  PAYORS,
} from './enums';
import { serviceItemSchema } from './masters';

const MAX_BPS = 10_000;
const MAX_SERVICES = 20;
const discountBps = z.number().int().min(0).max(MAX_BPS);
const slotTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Choose a slot');
const version = z.number().int().min(0);
const reason = z.string().trim().min(3, 'Enter a reason').max(200);

const plannedSurgerySchema = z.object({
  surgeonId: z.uuid().nullable(),
  surgeryDate: z.iso.date('Enter a date').nullable(),
  theatre: z.string().max(20).nullable(),
  slotStart: slotTime.nullable(),
  operationType: z.enum(OPERATION_TYPES).nullable(),
  anaesthesia: z.enum(ANAESTHESIA_TYPES).nullable(),
  eye: z.enum(EYES),
  bedCategory: z.enum(BED_CATEGORIES).nullable(),
  payor: z.enum(PAYORS).nullable(),
  discountBps,
});

export const confirmBookingSchema = plannedSurgerySchema.extend({
  services: z
    .array(z.object({ serviceId: z.uuid(), eye: z.enum(EYES).optional(), discountBps }))
    .max(MAX_SERVICES)
    .refine((items) => new Set(items.map((item) => item.serviceId)).size === items.length, {
      error: 'A service can be added only once',
    }),
  version,
});

export const pendingBookingSchema = confirmBookingSchema.extend({
  followUpDate: z.iso.date('Enter a follow-up date'),
});

export const postponeBookingSchema = z.object({
  reason,
  followUpDate: z.iso.date().optional(),
  version,
});

export const cancelBookingSchema = z.object({ reason, version });

export const bookingSchema = plannedSurgerySchema.extend({
  status: z.enum(BOOKING_STATUSES),
  services: z.array(
    z.object({ service: serviceItemSchema, eye: z.enum(EYES).nullable(), discountBps }),
  ),
  followUpDate: z.iso.date().nullable(),
  statusReason: z.string().nullable(),
  version,
});

export const bookingPlanSchema = z.object({
  package: serviceItemSchema,
  booking: bookingSchema.nullable(),
  defaults: z.object({ surgeonId: z.uuid(), surgeryDate: z.iso.date(), eye: z.enum(EYES) }),
});

export const slotSearchSchema = z.object({ date: z.iso.date() });
export const slotListSchema = z.array(
  z.object({ theatre: z.string(), startTime: slotTime, isTaken: z.boolean() }),
);

const counselledPatient = z.object({
  visitId: z.uuid(),
  patientName: z.string(),
  uhid: z.string(),
  packageName: z.string(),
  eye: z.enum(EYES),
  status: z.enum(BOOKING_STATUSES),
});

export const counsellingDashboardSchema = z.object({
  counts: z.object({
    counselled: z.number(),
    booked: z.number(),
    pending: z.number(),
    followUpsDue: z.number(),
  }),
  counsellings: z.array(counselledPatient.extend({ netPaise: z.number() })),
  followUps: z.array(counselledPatient.extend({ followUpDate: z.iso.date() })),
  otList: z.array(
    counselledPatient.extend({
      surgeryDate: z.iso.date(),
      theatre: z.string(),
      slotStart: slotTime,
      surgeonName: z.string(),
    }),
  ),
});

export type ConfirmBookingInput = z.infer<typeof confirmBookingSchema>;
export type PendingBookingInput = z.infer<typeof pendingBookingSchema>;
export type PostponeBookingInput = z.infer<typeof postponeBookingSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type Booking = z.infer<typeof bookingSchema>;
export type BookingPlan = z.infer<typeof bookingPlanSchema>;
export type SlotSearch = z.infer<typeof slotSearchSchema>;
export type OtSlot = z.infer<typeof slotListSchema>[number];
export type CounsellingDashboard = z.infer<typeof counsellingDashboardSchema>;
