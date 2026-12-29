import { Module } from '@nestjs/common';
import { DrizzleStaffRepository } from './drizzle-staff.repository';
import { StaffController } from './staff.controller';
import { STAFF_REPOSITORY } from './staff.repository';
import { StaffService } from './staff.service';

@Module({
  controllers: [StaffController],
  providers: [StaffService, { provide: STAFF_REPOSITORY, useClass: DrizzleStaffRepository }],
  exports: [StaffService],
})
export class StaffModule {}
