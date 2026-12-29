import type { Booking } from '@eye-emr/shared';

type Labels<K extends string> = Readonly<Record<K, string>>;

export const OPERATION_LABELS: Labels<NonNullable<Booking['operationType']>> = {
  DAY_CARE: 'Day care',
  INPATIENT: 'Inpatient',
  EMERGENCY: 'Emergency',
};

export const ANAESTHESIA_LABELS: Labels<NonNullable<Booking['anaesthesia']>> = {
  TOPICAL: 'Topical',
  LOCAL: 'Local',
  GENERAL: 'General',
};

export const BED_LABELS: Labels<NonNullable<Booking['bedCategory']>> = {
  GENERAL: 'General',
  TWIN: 'Twin',
  PRIVATE: 'Private',
  DELUXE: 'Deluxe',
};

export const PAYOR_LABELS: Labels<NonNullable<Booking['payor']>> = {
  SELF: 'Self',
  INSURANCE: 'Insurance',
  CORPORATE: 'Corporate',
  GOVERNMENT: 'Government',
};

export const STATUS_LABELS: Labels<Booking['status']> = {
  PENDING: 'Pending',
  CONFIRMED: 'Booked',
  POSTPONED: 'Postponed',
  CANCELLED: 'Cancelled',
};
