import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../common/errors/app-error';
import { MEDICAL_RECORD_REPOSITORY } from '../patients/medical-record.repository';
import type { MedicalRecordRepository } from '../patients/medical-record.repository';
import { ClinicalVisitService } from '../visits/clinical-visit.service';
import { ConsultationReader } from './consultation-reader.service';

@Injectable()
export class SigningService {
  constructor(
    @Inject(ClinicalVisitService) private readonly clinicalVisit: ClinicalVisitService,
    @Inject(ConsultationReader) private readonly reader: ConsultationReader,
    @Inject(MEDICAL_RECORD_REPOSITORY) private readonly records: MedicalRecordRepository,
  ) {}

  async sign(visitId: string, userId: string): Promise<void> {
    await this.clinicalVisit.change(visitId, async (visit) => {
      if (visit.stage !== 'DOCTOR') {
        throw new AppError('CONFLICT', 'The optometrist has not sent this patient yet');
      }
      await this.records.lockPatient(visit.patientId);
      const consultation = await this.reader.get(visitId);
      if (consultation.medicines.some((medicine) => medicine.isBlocking)) {
        throw new AppError('CONFLICT', 'Resolve the allergy clash before signing');
      }
      const nextStage = consultation.surgeryAdvice ? 'COUNSELOR' : 'BILLING';
      await this.clinicalVisit.sign(visit, nextStage, consultation.review, userId);
    });
  }
}
