import { Inject, Injectable } from '@nestjs/common';
import { addDuration, hospitalDate } from '@eye-emr/shared';
import type {
  AddDiagnosisInput,
  AddMedicineInput,
  AddOrderInput,
  ReviewInput,
  SurgeryAdviceInput,
} from '@eye-emr/shared';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { MasterService } from '../masters/master.service';
import { ClinicalVisitService } from '../visits/clinical-visit.service';
import type { ClinicalChange } from '../visits/clinical-visit.service';
import { VISIT_REPOSITORY } from '../visits/visit.repository';
import type { VisitRepository } from '../visits/visit.repository';
import { CONSULTATION_REPOSITORY } from './consultation.repository';
import type { ConsultationEntry, ConsultationRepository } from './consultation.repository';

@Injectable()
export class ConsultationService {
  constructor(
    @Inject(CONSULTATION_REPOSITORY) private readonly consultations: ConsultationRepository,
    @Inject(VISIT_REPOSITORY) private readonly visits: VisitRepository,
    @Inject(ClinicalVisitService) private readonly clinicalVisit: ClinicalVisitService,
    @Inject(MasterService) private readonly masterService: MasterService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async addDiagnosis(visitId: string, input: AddDiagnosisInput, userId: string): Promise<void> {
    await this.masterService.requireDiagnosis(input.diagnosisId, input.eye);
    await this.change(visitId, userId, async () => {
      const existing = await this.consultations.listDiagnoses(visitId);
      const diagnosis = { ...input, isPrimary: existing.length === 0 };
      const id = await this.consultations.addDiagnosis(visitId, diagnosis, userId);
      return addition('visit_diagnosis', id, diagnosis);
    });
  }

  async removeDiagnosis(visitId: string, id: string, userId: string): Promise<void> {
    await this.change(visitId, userId, async () => {
      const removal = await this.removeEntry('diagnosis', visitId, id, userId);
      const [first, ...others] = await this.consultations.listDiagnoses(visitId);
      if (first && ![first, ...others].some((diagnosis) => diagnosis.isPrimary)) {
        await this.consultations.makePrimary(visitId, first.id, userId);
      }
      return removal;
    });
  }

  async addMedicine(
    visitId: string,
    { replacesId, ...medicine }: AddMedicineInput,
    userId: string,
  ): Promise<void> {
    await this.masterService.requireMedicine(medicine.medicineId, medicine.eye);
    await this.change(visitId, userId, async () => {
      if (replacesId) {
        await this.clinicalVisit.record(
          await this.removeEntry('medicine', visitId, replacesId, userId),
          userId,
        );
      }
      const id = await this.consultations.addMedicine(visitId, medicine, userId);
      return addition('visit_medicine', id, medicine);
    });
  }

  async overrideAllergy(
    visitId: string,
    id: string,
    reason: string,
    userId: string,
  ): Promise<void> {
    await this.change(visitId, userId, async () => {
      if (!(await this.consultations.overrideAllergy(visitId, id, reason, userId))) {
        throw alreadyRemoved();
      }
      return {
        entity: 'visit_medicine',
        entityId: id,
        action: 'OVERRIDE_ALLERGY',
        after: { reason },
      };
    });
  }

  async addOrder(visitId: string, input: AddOrderInput, userId: string): Promise<void> {
    await this.masterService.requireService(input.serviceId, ['INVESTIGATION'], input.eye);
    await this.change(visitId, userId, async () => {
      const id = await this.consultations.addOrder(visitId, input, userId);
      return addition('visit_order', id, input);
    });
  }

  async remove(
    entry: ConsultationEntry,
    visitId: string,
    id: string,
    userId: string,
  ): Promise<void> {
    await this.change(visitId, userId, () => this.removeEntry(entry, visitId, id, userId));
  }

  async saveSurgeryAdvice(
    visitId: string,
    input: SurgeryAdviceInput,
    userId: string,
  ): Promise<void> {
    await this.masterService.requireService(input.packageServiceId, ['PACKAGE'], input.eye);
    await this.change(visitId, userId, async () => {
      const before = await this.consultations.findSurgeryAdvice(visitId);
      await this.consultations.saveSurgeryAdvice(visitId, input, userId);
      return {
        entity: 'surgery_advice',
        entityId: visitId,
        action: 'SAVE',
        ...(before && { before }),
        after: input,
      };
    });
  }

  async removeSurgeryAdvice(visitId: string, userId: string): Promise<void> {
    await this.change(visitId, userId, async () => {
      if (!(await this.consultations.removeSurgeryAdvice(visitId, userId))) {
        throw alreadyRemoved();
      }
      return { entity: 'surgery_advice', entityId: visitId, action: 'REMOVE' };
    });
  }

  async saveReview(visitId: string, input: ReviewInput, userId: string): Promise<void> {
    const now = this.clock.now();
    const review = { ...input, date: addDuration(hospitalDate(now), input) };
    await this.change(visitId, userId, async () => {
      await this.visits.saveReview(visitId, review, userId, now);
      return { entity: 'visit', entityId: visitId, action: 'SET_REVIEW', after: review };
    });
  }

  private change(
    visitId: string,
    userId: string,
    work: () => Promise<ClinicalChange>,
  ): Promise<void> {
    return this.clinicalVisit.change(visitId, async () => {
      await this.clinicalVisit.record(await work(), userId);
    });
  }

  private async removeEntry(
    entry: ConsultationEntry,
    visitId: string,
    id: string,
    userId: string,
  ): Promise<ClinicalChange> {
    if (!(await this.consultations.remove(entry, visitId, id, userId))) {
      throw alreadyRemoved();
    }
    return { entity: `visit_${entry}`, entityId: id, action: 'REMOVE' };
  }
}

function addition(entity: string, id: string | undefined, after: object): ClinicalChange {
  if (!id) {
    throw new AppError('CONFLICT', 'This is already added');
  }
  return { entity, entityId: id, action: 'ADD', after };
}

const alreadyRemoved = (): AppError => new AppError('NOT_FOUND', 'This entry was already removed');
