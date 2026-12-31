import { Inject, Injectable } from '@nestjs/common';
import { hospitalDate, startDateOf } from '@eye-emr/shared';
import type { Queue } from '@eye-emr/shared';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { VISIT_REPOSITORY } from './visit.repository';
import type { VisitRepository } from './visit.repository';

const CARRY_OVER = { value: 30, unit: 'D' } as const;

@Injectable()
export class QueueService {
  constructor(
    @Inject(VISIT_REPOSITORY) private readonly visits: VisitRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async get(): Promise<Queue> {
    const now = this.clock.now();
    const today = hospitalDate(now);
    const entries = await this.visits.listQueue({
      today,
      unfinishedSince: startDateOf(today, CARRY_OVER),
    });
    return { asOf: now.toISOString(), entries };
  }
}
