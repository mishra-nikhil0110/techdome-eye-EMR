import { Inject, Injectable } from '@nestjs/common';
import { addDuration, DEFAULT_REVIEW, hospitalDate } from '@eye-emr/shared';
import type { Consultation } from '@eye-emr/shared';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { VISIT_REPOSITORY } from '../visits/visit.repository';
import type { VisitRepository } from '../visits/visit.repository';
import { withClashes } from './allergy-clash';
import { CONSULTATION_REPOSITORY } from './consultation.repository';
import type { ConsultationRepository } from './consultation.repository';

@Injectable()
export class ConsultationReader {
  constructor(
    @Inject(CONSULTATION_REPOSITORY) private readonly consultations: ConsultationRepository,
    @Inject(VISIT_REPOSITORY) private readonly visits: VisitRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async get(visitId: string): Promise<Consultation> {
    const outcome = await this.visits.findOutcome(visitId);
    if (!outcome) {
      throw new AppError('NOT_FOUND', 'Visit not found');
    }
    const [diagnoses, medicines, orders, surgeryAdvice] = await Promise.all([
      this.consultations.listDiagnoses(visitId),
      this.listMedicines(visitId),
      this.consultations.listOrders(visitId),
      this.consultations.findSurgeryAdvice(visitId),
    ]);
    const review = outcome.review ?? this.defaultReview();
    return { diagnoses, medicines, orders, surgeryAdvice, review, signature: outcome.signature };
  }

  async listMedicines(visitId: string): Promise<Consultation['medicines']> {
    const [medicines, clashes] = await Promise.all([
      this.consultations.listMedicines(visitId),
      this.consultations.listClashes(visitId),
    ]);
    return medicines.map((medicine) => withClashes(medicine, clashes));
  }

  private defaultReview(): Consultation['review'] {
    const today = hospitalDate(this.clock.now());
    return { ...DEFAULT_REVIEW, date: addDuration(today, DEFAULT_REVIEW) };
  }
}
