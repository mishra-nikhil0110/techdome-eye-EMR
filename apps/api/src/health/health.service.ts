import { Inject, Injectable } from '@nestjs/common';
import type { Health } from '@eye-emr/shared';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';

@Injectable()
export class HealthService {
  constructor(@Inject(CLOCK) private readonly clock: Clock) {}

  check(): Health {
    return { status: 'ok', time: this.clock.now().toISOString() };
  }
}
