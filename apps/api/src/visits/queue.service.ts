import { Inject, Injectable } from '@nestjs/common';
import { hospitalDate } from '@eye-emr/shared';
import type { Queue } from '@eye-emr/shared';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { VISIT_REPOSITORY } from './visit.repository';
import type { VisitRepository } from './visit.repository';

@Injectable()
export class QueueService {
  constructor(
    @Inject(VISIT_REPOSITORY) private readonly visits: VisitRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async getToday(): Promise<Queue> {
    const now = this.clock.now();
    return { asOf: now.toISOString(), entries: await this.visits.listQueue(hospitalDate(now)) };
  }
}
