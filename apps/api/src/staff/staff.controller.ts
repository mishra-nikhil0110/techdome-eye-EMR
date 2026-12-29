import { Controller, Get, Inject } from '@nestjs/common';
import { ROLES } from '@eye-emr/shared';
import type { Doctor } from '@eye-emr/shared';
import { Roles } from '../auth/access.decorators';
import { StaffService } from './staff.service';

@Controller('doctors')
export class StaffController {
  constructor(@Inject(StaffService) private readonly staffService: StaffService) {}

  @Roles(...ROLES)
  @Get()
  listDoctors(): Promise<Doctor[]> {
    return this.staffService.listDoctors();
  }
}
