import { canMoveBooking, estimateBooking, missingBookingFields } from './booking';

const mics = {
  ratesPaise: { GENERAL: 3_500_000, TWIN: 4_000_000, PRIVATE: 4_800_000, DELUXE: 5_800_000 },
  maxDiscountBps: 1_000,
};

describe('booking rules', () => {
  it('prices the package again when the bed category changes', () => {
    const items = [{ ...mics, discountBps: 0 }];
    expect(estimateBooking(items, 'GENERAL').netPaise).toBe(3_500_000);
    expect(estimateBooking(items, 'PRIVATE').netPaise).toBe(4_800_000);
  });

  it('allows a discount up to the limit and flags one above it', () => {
    const allowed = estimateBooking([{ ...mics, discountBps: 1_000 }], 'PRIVATE');
    expect(allowed).toMatchObject({ netPaise: 4_320_000, needsApproval: false });
    const excessive = estimateBooking([{ ...mics, discountBps: 1_500 }], 'PRIVATE');
    expect(excessive.needsApproval).toBe(true);
  });

  it('lists the fields still needed to confirm', () => {
    const details = {
      surgeonId: 'id',
      surgeryDate: '2026-12-30',
      theatre: 'OT-1',
      slotStart: '09:30',
      operationType: 'DAY_CARE',
      anaesthesia: null,
      bedCategory: 'PRIVATE',
      payor: 'SELF',
    };
    expect(missingBookingFields(details)).toEqual(['anaesthesia']);
  });

  it('never reopens a cancelled booking', () => {
    expect(canMoveBooking('CANCELLED', 'CONFIRMED')).toBe(false);
    expect(canMoveBooking('CONFIRMED', 'CONFIRMED')).toBe(false);
    expect(canMoveBooking('CONFIRMED', 'POSTPONED')).toBe(true);
    expect(canMoveBooking(undefined, 'CONFIRMED')).toBe(true);
  });
});
