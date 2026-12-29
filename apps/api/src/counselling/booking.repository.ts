import type {
  Booking,
  ConfirmBookingInput,
  CounsellingDashboard,
  Eye,
  OtSlot,
} from '@eye-emr/shared';

export const BOOKING_REPOSITORY = Symbol('BOOKING_REPOSITORY');

export interface AdviceRecord {
  readonly id: string;
  readonly packageServiceId: string;
  readonly eye: Eye;
  readonly doctorId: string;
}

export interface BookedService {
  readonly serviceId: string;
  readonly eye: Eye | null;
  readonly discountBps: number;
}

export interface BookingRecord extends Omit<Booking, 'services'> {
  readonly id: string;
  readonly services: readonly BookedService[];
}

export type BookingChanges = Partial<Omit<BookingRecord, 'id' | 'services' | 'version'>> &
  Pick<Booking, 'status'>;

export interface BookingWrite {
  readonly advice: AdviceRecord;
  readonly current: BookingRecord | undefined;
  readonly changes: BookingChanges;
  readonly services?: ConfirmBookingInput['services'];
}

type DashboardPatient = Omit<CounsellingDashboard['followUps'][number], 'followUpDate'>;

export interface CounsellingRecord extends DashboardPatient {
  readonly packageServiceId: string;
  readonly bedCategory: Booking['bedCategory'];
  readonly discountBps: number;
  readonly services: readonly BookedService[];
}

export interface BookingRepository {
  findAdvice(visitId: string): Promise<AdviceRecord | undefined>;
  findBooking(adviceId: string): Promise<BookingRecord | undefined>;
  save(write: BookingWrite, authorId: string): Promise<string>;
  isBilled(bookingId: string): Promise<boolean>;
  listHolidays(): Promise<ReadonlySet<string>>;
  listSlots(date: string): Promise<OtSlot[]>;
  listChangedSince(instant: Date): Promise<CounsellingRecord[]>;
  listFollowUpsDue(today: string): Promise<CounsellingDashboard['followUps']>;
  listOperations(from: string): Promise<CounsellingDashboard['otList']>;
}
