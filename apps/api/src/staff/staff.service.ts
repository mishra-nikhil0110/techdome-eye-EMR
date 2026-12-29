import { Inject, Injectable } from '@nestjs/common';
import type { Doctor } from '@eye-emr/shared';
import { AppError } from '../common/errors/app-error';
import { STAFF_REPOSITORY } from './staff.repository';
import type { StaffRepository } from './staff.repository';

@Injectable()
export class StaffService {
  constructor(@Inject(STAFF_REPOSITORY) private readonly staff: StaffRepository) {}

  listDoctors(): Promise<Doctor[]> {
    return this.staff.listDoctors();
  }

  async requireDoctor(doctorId: string): Promise<Doctor> {
    const doctors = await this.staff.listDoctors();
    const doctor = doctors.find((candidate) => candidate.id === doctorId);
    if (!doctor) {
      throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields', {
        doctorId: 'Choose a doctor from the list',
      });
    }
    return doctor;
  }
}
