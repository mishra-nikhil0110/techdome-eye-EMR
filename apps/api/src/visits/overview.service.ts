import { Inject, Injectable } from '@nestjs/common';
import type { Overview } from '@eye-emr/shared';
import { AppError } from '../common/errors/app-error';
import { PatientService } from '../patients/patient.service';
import { VISIT_REPOSITORY } from './visit.repository';
import type { VisitRepository } from './visit.repository';
import { VisitService } from './visit.service';

@Injectable()
export class OverviewService {
  constructor(
    @Inject(VisitService) private readonly visitService: VisitService,
    @Inject(PatientService) private readonly patientService: PatientService,
    @Inject(VISIT_REPOSITORY) private readonly visits: VisitRepository,
  ) {}

  async get(visitId: string): Promise<Overview> {
    const visit = await this.visitService.get(visitId);
    const [patient, alerts, creation, journey] = await Promise.all([
      this.patientService.get(visit.patientId),
      this.patientService.findAlerts(visit.patientId),
      this.visits.findCreation(visitId),
      this.visits.listJourney(visitId),
    ]);
    if (!creation) {
      throw new AppError('NOT_FOUND', 'Visit not found');
    }
    return {
      patient,
      visit,
      ...alerts,
      registeredAt: creation.createdAt.toISOString(),
      registeredBy: creation.createdBy,
      journey,
    };
  }
}
