import { Controller, Get, Inject } from '@nestjs/common';
import type { Health } from '@eye-emr/shared';
import { Public } from '../auth/access.decorators';
import { HealthService } from './health.service';

@Public()
@Controller('health')
export class HealthController {
  constructor(@Inject(HealthService) private readonly healthService: HealthService) {}

  @Get()
  check(): Health {
    return this.healthService.check();
  }
}
