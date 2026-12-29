import { estimateBooking, missingBookingFields } from '@eye-emr/shared';
import type {
  Booking,
  BookingPlan,
  ConfirmBookingInput,
  Estimate,
  Eye,
  ServiceItem,
} from '@eye-emr/shared';

export interface BookedItem {
  readonly service: ServiceItem;
  readonly eye: Eye | null;
  readonly discountBps: number;
}

export interface BookingForm extends Omit<ConfirmBookingInput, 'services' | 'version'> {
  readonly services: readonly BookedItem[];
}

export type ChangeBooking = (change: Partial<BookingForm>) => void;

export function toForm({ booking, defaults }: BookingPlan): BookingForm {
  if (booking) {
    return { ...pickPlan(booking), surgeryDate: booking.surgeryDate ?? defaults.surgeryDate };
  }
  return {
    ...defaults,
    theatre: null,
    slotStart: null,
    operationType: 'DAY_CARE',
    anaesthesia: null,
    bedCategory: 'GENERAL',
    payor: 'SELF',
    discountBps: 0,
    services: [],
  };
}

const pickPlan = (booking: Booking): BookingForm => ({
  surgeonId: booking.surgeonId,
  surgeryDate: booking.surgeryDate,
  theatre: booking.theatre,
  slotStart: booking.slotStart,
  operationType: booking.operationType,
  anaesthesia: booking.anaesthesia,
  eye: booking.eye,
  bedCategory: booking.bedCategory,
  payor: booking.payor,
  discountBps: booking.discountBps,
  services: booking.services,
});

export const toInput = (form: BookingForm, version: number): ConfirmBookingInput => ({
  ...form,
  version,
  services: form.services.map(({ service, eye, discountBps }) => ({
    serviceId: service.id,
    discountBps,
    ...(eye && { eye }),
  })),
});

export const estimateFor = (packageItem: ServiceItem, form: BookingForm): Estimate =>
  estimateBooking(
    [
      { ...packageItem, discountBps: form.discountBps },
      ...form.services.map(({ service, discountBps }) => ({ ...service, discountBps })),
    ],
    form.bedCategory,
  );

export interface Blockers {
  readonly missing: readonly ReturnType<typeof missingBookingFields>[number][];
  readonly isPast: boolean;
  readonly needsApproval: boolean;
}

export const findBlockers = (
  form: BookingForm,
  needsApproval: boolean,
  today: string,
): Blockers => ({
  missing: [...missingBookingFields(form)],
  isPast: form.surgeryDate !== null && form.surgeryDate < today,
  needsApproval,
});
