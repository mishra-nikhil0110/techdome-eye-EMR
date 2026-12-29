import type { Doctor } from '@eye-emr/shared';

export const STAFF_REPOSITORY = Symbol('STAFF_REPOSITORY');

export interface StaffRepository {
  listDoctors(): Promise<Doctor[]>;
}
