import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { createVisitSchema, ROLES } from '@eye-emr/shared';
import type {
  CreateVisitInput,
  CreateVisitResult,
  Overview,
  Queue,
  SessionUser,
  Visit,
} from '@eye-emr/shared';
import { z } from 'zod';
import { CurrentUser, Roles } from '../auth/access.decorators';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe';
import { OverviewService } from './overview.service';
import { QueueService } from './queue.service';
import { VisitService } from './visit.service';

@Controller()
export class VisitController {
  constructor(
    @Inject(VisitService) private readonly visitService: VisitService,
    @Inject(QueueService) private readonly queueService: QueueService,
    @Inject(OverviewService) private readonly overviewService: OverviewService,
  ) {}

  @Roles('FRONT_OFFICE')
  @Post('visits')
  @HttpCode(200)
  create(
    @Body(new ZodValidationPipe(createVisitSchema)) input: CreateVisitInput,
    @CurrentUser() user: SessionUser,
  ): Promise<CreateVisitResult> {
    return this.visitService.create(input, user.id);
  }

  @Roles('BILLING')
  @Get('patients/:id/visits')
  listByPatient(@Param('id', new ZodValidationPipe(z.uuid())) id: string): Promise<Visit[]> {
    return this.visitService.listByPatient(id);
  }

  @Roles(...ROLES)
  @Get('queue')
  getQueue(): Promise<Queue> {
    return this.queueService.getToday();
  }

  @Roles(...ROLES)
  @Get('visits/:id/overview')
  getOverview(@Param('id', new ZodValidationPipe(z.uuid())) id: string): Promise<Overview> {
    return this.overviewService.get(id);
  }
}
