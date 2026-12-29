import {
  ANAESTHESIA_TYPES,
  BED_CATEGORIES,
  BILL_STATUSES,
  BOOKING_STATUSES,
  COMPLAINT_SITES,
  DURATION_UNITS,
  EYES,
  GENDERS,
  HISTORY_TYPES,
  IOP_METHODS,
  PAY_MODES,
  QUEUE_STAGES,
  ROLES,
  SERVICE_CATEGORIES,
  SERVICE_TYPES,
  SURGERY_PRIORITIES,
  VISION_KINDS,
} from '@eye-emr/shared';
import { pgEnum } from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ROLES);
export const genderEnum = pgEnum('gender', GENDERS);
export const eyeEnum = pgEnum('eye', EYES);
export const complaintSiteEnum = pgEnum('complaint_site', COMPLAINT_SITES);
export const durationUnitEnum = pgEnum('duration_unit', DURATION_UNITS);
export const historyTypeEnum = pgEnum('history_type', HISTORY_TYPES);
export const queueStageEnum = pgEnum('queue_stage', QUEUE_STAGES);
export const visionKindEnum = pgEnum('vision_kind', VISION_KINDS);
export const iopMethodEnum = pgEnum('iop_method', IOP_METHODS);
export const surgeryPriorityEnum = pgEnum('surgery_priority', SURGERY_PRIORITIES);
export const bookingStatusEnum = pgEnum('booking_status', BOOKING_STATUSES);
export const anaesthesiaEnum = pgEnum('anaesthesia', ANAESTHESIA_TYPES);
export const bedCategoryEnum = pgEnum('bed_category', BED_CATEGORIES);
export const serviceTypeEnum = pgEnum('service_type', SERVICE_TYPES);
export const serviceCategoryEnum = pgEnum('service_category', SERVICE_CATEGORIES);
export const billStatusEnum = pgEnum('bill_status', BILL_STATUSES);
export const payModeEnum = pgEnum('pay_mode', PAY_MODES);
