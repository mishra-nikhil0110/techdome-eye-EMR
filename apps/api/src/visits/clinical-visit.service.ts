import { Inject, Injectable } from '@nestjs/common';
import type { QueueStage } from '@eye-emr/shared';
import { AUDIT_REPOSITORY } from '../audit/audit.repository';
import type { AuditRepository } from '../audit/audit.repository';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { UNIT_OF_WORK } from '../database/unit-of-work';
import type { UnitOfWork } from '../database/unit-of-work';
import { VISIT_REPOSITORY } from './visit.repository';
import type { LockedVisit, ReviewPlan, VisitRepository } from './visit.repository';

export interface ClinicalChange {
  readonly entity: string;
  readonly entityId: string;
  readonly action: string;
  readonly before?: object;
  readonly after?: object;
}

@Injectable()
export class ClinicalVisitService {
  constructor(
    @Inject(VISIT_REPOSITORY) private readonly visits: VisitRepository,
    @Inject(AUDIT_REPOSITORY) private readonly audit: AuditRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  change<T>(visitId: string, work: (visit: LockedVisit) => Promise<T>): Promise<T> {
    return this.withLock(visitId, (visit) => {
      if (visit.signedAt) {
        throw new AppError('CONFLICT', 'This visit is signed and can no longer be changed');
      }
      return work(visit);
    });
  }

  changeSigned<T>(visitId: string, work: (visit: LockedVisit) => Promise<T>): Promise<T> {
    return this.withLock(visitId, (visit) => {
      if (!visit.signedAt) {
        throw new AppError('CONFLICT', 'The doctor has not signed this visit yet');
      }
      return work(visit);
    });
  }

  record(change: ClinicalChange, userId: string): Promise<void> {
    return this.audit.record({ ...change, userId, at: this.clock.now() });
  }

  async sign(
    visit: LockedVisit,
    stage: QueueStage,
    review: ReviewPlan,
    userId: string,
  ): Promise<void> {
    const change = { visitId: visit.id, stage, enteredAt: this.clock.now(), enteredBy: userId };
    await this.visits.sign(change, review);
    await this.visits.recordStage(change);
    await this.record(
      {
        entity: 'visit',
        entityId: visit.id,
        action: 'SIGN',
        before: { stage: visit.stage },
        after: { stage, review },
      },
      userId,
    );
  }

  async moveTo(visit: LockedVisit, stage: QueueStage, userId: string): Promise<void> {
    const enteredAt = this.clock.now();
    await this.visits.setStage({ visitId: visit.id, stage, enteredAt, enteredBy: userId });
    await this.visits.recordStage({ visitId: visit.id, stage, enteredAt, enteredBy: userId });
    await this.record(
      {
        entity: 'visit',
        entityId: visit.id,
        action: 'MOVE',
        before: { stage: visit.stage },
        after: { stage },
      },
      userId,
    );
  }

  private withLock<T>(visitId: string, work: (visit: LockedVisit) => Promise<T>): Promise<T> {
    return this.unitOfWork.run(async () => {
      const visit = await this.visits.lock(visitId);
      if (!visit) {
        throw new AppError('NOT_FOUND', 'Visit not found');
      }
      return work(visit);
    });
  }
}
