import type { BedCategory, BookingStatus } from '../enums';
import { priceLine, sumPaise } from './money';
import type { LinePrice } from './money';

const ALLOWED_SOURCES: Readonly<Record<BookingStatus, readonly (BookingStatus | 'NEW')[]>> = {
  CONFIRMED: ['NEW', 'PENDING', 'POSTPONED'],
  PENDING: ['NEW', 'PENDING', 'POSTPONED'],
  POSTPONED: ['NEW', 'PENDING', 'CONFIRMED'],
  CANCELLED: ['NEW', 'PENDING', 'POSTPONED', 'CONFIRMED'],
};

export const canMoveBooking = (from: BookingStatus | undefined, to: BookingStatus): boolean =>
  ALLOWED_SOURCES[to].includes(from ?? 'NEW');

export const BOOKING_FIELD_LABELS = {
  surgeonId: 'Surgeon',
  surgeryDate: 'Surgery date',
  theatre: 'Theatre',
  slotStart: 'Slot',
  operationType: 'Operation type',
  anaesthesia: 'Anaesthesia',
  bedCategory: 'Bed category',
  payor: 'Payor',
} as const;

export type RequiredBookingField = keyof typeof BOOKING_FIELD_LABELS;

export const missingBookingFields = (
  details: Readonly<Record<RequiredBookingField, string | null>>,
): readonly RequiredBookingField[] =>
  (Object.keys(BOOKING_FIELD_LABELS) as RequiredBookingField[]).filter((field) => !details[field]);

export interface EstimateItem {
  readonly ratesPaise: Readonly<Record<BedCategory, number>>;
  readonly maxDiscountBps: number;
  readonly discountBps: number;
}

export interface Estimate {
  readonly lines: readonly (LinePrice & { readonly ratePaise: number })[];
  readonly netPaise: number;
  readonly needsApproval: boolean;
}

export function estimateBooking(
  items: readonly EstimateItem[],
  bedCategory: BedCategory | null,
): Estimate {
  const lines = items.map(({ ratesPaise, maxDiscountBps, discountBps }) => {
    const ratePaise = ratesPaise[bedCategory ?? 'GENERAL'];
    return { ratePaise, ...priceLine({ ratePaise, quantity: 1, discountBps, maxDiscountBps }) };
  });
  return {
    lines,
    netPaise: sumPaise(lines.map((line) => line.netPaise)),
    needsApproval: lines.some((line) => line.needsApproval),
  };
}
