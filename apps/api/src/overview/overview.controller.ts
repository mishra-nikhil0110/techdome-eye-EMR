import { Controller, Get, Inject, Param } from '@nestjs/common';
import { ROLES } from '@eye-emr/shared';
import type { Overview, SessionUser } from '@eye-emr/shared';
import { CurrentUser, Roles } from '../auth/access.decorators';
import { idPipe } from '../common/validation/id-pipe';
import { OverviewService } from './overview.service';

@Roles(...ROLES)
@Controller('visits/:id/overview')
export class OverviewController {
  constructor(@Inject(OverviewService) private readonly overviewService: OverviewService) {}

  @Get()
  get(@Param('id', idPipe) id: string, @CurrentUser() user: SessionUser): Promise<Overview> {
    return this.overviewService.get(id, user.role);
  }
}
