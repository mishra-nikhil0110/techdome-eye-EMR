import { Inject, Injectable } from '@nestjs/common';
import { hospitalDate } from '@eye-emr/shared';
import type { CreateVisitInput, CreateVisitResult, Visit } from '@eye-emr/shared';
import { AUDIT_REPOSITORY } from '../audit/audit.repository';
import type { AuditRepository } from '../audit/audit.repository';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { UNIT_OF_WORK } from '../database/unit-of-work';
import type { UnitOfWork } from '../database/unit-of-work';
import { PatientService } from '../patients/patient.service';
import { StaffService } from '../staff/staff.service';
import { VISIT_REPOSITORY } from './visit.repository';
import type { VisitRepository } from './visit.repository';

@Injectable()
export class VisitService {
  constructor(
    @Inject(VISIT_REPOSITORY) private readonly visits: VisitRepository,
    @Inject(PatientService) private readonly patientService: PatientService,
    @Inject(StaffService) private readonly staffService: StaffService,
    @Inject(AUDIT_REPOSITORY) private readonly audit: AuditRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async create(input: CreateVisitInput, authorId: string): Promise<CreateVisitResult> {
    await this.patientService.get(input.patientId);
    await this.staffService.requireDoctor(input.doctorId);
    const visitDate = hospitalDate(this.clock.now());
    return this.unitOfWork.run(async () => {
      const isNew = await this.start(input, visitDate, authorId);
      const visit = await this.visits.findByPatientAndDate(input.patientId, visitDate);
      return { visit: requireVisit(visit), isNew };
    });
  }

  async get(id: string): Promise<Visit> {
    return requireVisit(await this.visits.findById(id));
  }

  listByPatient(patientId: string): Promise<Visit[]> {
    return this.visits.listByPatient(patientId);
  }

  private async start(
    input: CreateVisitInput,
    visitDate: string,
    authorId: string,
  ): Promise<boolean> {
    const now = this.clock.now();
    const visitId = await this.visits.createIfAbsent({
      ...input,
      visitDate,
      createdAt: now,
      authorId,
    });
    if (!visitId) {
      return false;
    }
    await this.visits.recordStage({
      visitId,
      stage: 'OPTOM',
      enteredAt: now,
      enteredBy: authorId,
    });
    await this.audit.record({
      entity: 'visit',
      entityId: visitId,
      action: 'CREATE',
      after: { ...input, visitDate, stage: 'OPTOM' },
      userId: authorId,
      at: now,
    });
    return true;
  }
}

function requireVisit(visit: Visit | undefined): Visit {
  if (!visit) {
    throw new AppError('NOT_FOUND', 'Visit not found');
  }
  return visit;
}
