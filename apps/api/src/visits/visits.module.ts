import { Module } from '@nestjs/common';
import { PatientsModule } from '../patients/patients.module';
import { StaffModule } from '../staff/staff.module';
import { ClinicalVisitService } from './clinical-visit.service';
import { DrizzleVisitRepository } from './drizzle-visit.repository';
import { OverviewService } from './overview.service';
import { QueueService } from './queue.service';
import { VisitController } from './visit.controller';
import { VISIT_REPOSITORY } from './visit.repository';
import { VisitService } from './visit.service';

@Module({
  imports: [PatientsModule, StaffModule],
  controllers: [VisitController],
  providers: [
    VisitService,
    ClinicalVisitService,
    QueueService,
    OverviewService,
    { provide: VISIT_REPOSITORY, useClass: DrizzleVisitRepository },
  ],
  exports: [VisitService, ClinicalVisitService, VISIT_REPOSITORY],
})
export class VisitsModule {}
