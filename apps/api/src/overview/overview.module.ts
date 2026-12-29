import { Module } from '@nestjs/common';
import { BillingModule } from '../billing/billing.module';
import { ConsultationModule } from '../consultation/consultation.module';
import { CounsellingModule } from '../counselling/counselling.module';
import { MastersModule } from '../masters/masters.module';
import { OptometryModule } from '../optometry/optometry.module';
import { PatientsModule } from '../patients/patients.module';
import { VisitsModule } from '../visits/visits.module';
import { OverviewController } from './overview.controller';
import { OverviewService } from './overview.service';
import { StageSummaryService } from './stage-summary.service';

@Module({
  imports: [
    BillingModule,
    ConsultationModule,
    CounsellingModule,
    MastersModule,
    OptometryModule,
    PatientsModule,
    VisitsModule,
  ],
  controllers: [OverviewController],
  providers: [OverviewService, StageSummaryService],
})
export class OverviewModule {}
