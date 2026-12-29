import { Inject, Injectable } from '@nestjs/common';
import type { Overview, Role } from '@eye-emr/shared';
import { AppError } from '../common/errors/app-error';
import { PatientService } from '../patients/patient.service';
import { VISIT_REPOSITORY } from '../visits/visit.repository';
import type { VisitRepository } from '../visits/visit.repository';
import { VisitService } from '../visits/visit.service';
import { StageSummaryService } from './stage-summary.service';

@Injectable()
export class OverviewService {
  constructor(
    @Inject(VisitService) private readonly visitService: VisitService,
    @Inject(PatientService) private readonly patientService: PatientService,
    @Inject(VISIT_REPOSITORY) private readonly visits: VisitRepository,
    @Inject(StageSummaryService) private readonly stageSummaries: StageSummaryService,
  ) {}

  async get(visitId: string, role: Role): Promise<Overview> {
    const visit = await this.visitService.get(visitId);
    const [patient, alerts, creation, journey, summaries] = await Promise.all([
      this.patientService.get(visit.patientId),
      this.patientService.findAlerts(visit.patientId),
      this.visits.findCreation(visitId),
      this.visits.listJourney(visitId),
      this.stageSummaries.list(visitId, role),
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
      summaries,
    };
  }
}
