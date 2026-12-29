import { bookingSchema } from '@eye-emr/shared';
import type { surgeryBookings } from '../database/schema';
import type { BookedService, BookingRecord } from './booking.repository';

const HOURS_AND_MINUTES = 5;
const recordSchema = bookingSchema.omit({ services: true });

export const toShortTime = (time: string): string => time.slice(0, HOURS_AND_MINUTES);

export const toBookingRecord = (
  row: typeof surgeryBookings.$inferSelect,
  services: readonly BookedService[],
): BookingRecord => ({
  ...recordSchema.parse({ ...row, slotStart: row.slotStart && toShortTime(row.slotStart) }),
  id: row.id,
  services,
});
