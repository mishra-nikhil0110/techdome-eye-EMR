export const ROLES = [
  'FRONT_OFFICE',
  'OPTOMETRIST',
  'DOCTOR',
  'COUNSELOR',
  'BILLING',
  'ADMIN',
] as const;
export const GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const;
export const EYES = ['RE', 'LE', 'BE'] as const;
export const COMPLAINT_SITES = ['RE', 'LE', 'BE', 'RE>LE', 'LE>RE', 'NA'] as const;
export const DURATION_UNITS = ['D', 'W', 'M', 'Y'] as const;
export const HISTORY_TYPES = ['OCULAR', 'SYSTEMIC', 'FAMILY'] as const;
export const QUEUE_STAGES = ['OPTOM', 'DOCTOR', 'COUNSELOR', 'BILLING', 'DONE'] as const;
export const VISION_KINDS = ['UNAIDED', 'PINHOLE', 'WITH_GLASSES', 'BCVA'] as const;
export const IOP_METHODS = ['NCT', 'GAT', 'ICARE', 'SCHIOTZ', 'DIGITAL'] as const;
export const SURGERY_PRIORITIES = ['ROUTINE', 'URGENT'] as const;
export const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'POSTPONED', 'CANCELLED'] as const;
export const ANAESTHESIA_TYPES = ['TOPICAL', 'LOCAL', 'GENERAL'] as const;
export const OPERATION_TYPES = ['DAY_CARE', 'INPATIENT', 'EMERGENCY'] as const;
export const PAYORS = ['SELF', 'INSURANCE', 'CORPORATE', 'GOVERNMENT'] as const;
export const BED_CATEGORIES = ['GENERAL', 'TWIN', 'PRIVATE', 'DELUXE'] as const;
export const SERVICE_TYPES = ['OPD', 'IPD', 'ALL'] as const;
export const SERVICE_CATEGORIES = [
  'CONSULTATION',
  'INVESTIGATION',
  'PROCEDURE',
  'PACKAGE',
] as const;
export const BILL_STATUSES = ['DRAFT', 'SAVED', 'CANCELLED'] as const;
export const PAY_MODES = ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'] as const;

export type Role = (typeof ROLES)[number];
export type Eye = (typeof EYES)[number];
export type QueueStage = (typeof QUEUE_STAGES)[number];
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export type BedCategory = (typeof BED_CATEGORIES)[number];
export type PayMode = (typeof PAY_MODES)[number];
