import { Module } from '@nestjs/common';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { BillingModule } from './billing/billing.module';
import { ConsultationModule } from './consultation/consultation.module';
import { CounsellingModule } from './counselling/counselling.module';
import { HealthModule } from './health/health.module';
import { MastersModule } from './masters/masters.module';
import { OptometryModule } from './optometry/optometry.module';
import { OverviewModule } from './overview/overview.module';
import { PatientsModule } from './patients/patients.module';
import { StaffModule } from './staff/staff.module';
import { VisitsModule } from './visits/visits.module';

@Module({
  imports: [
    ConfigModule,
    CommonModule,
    DatabaseModule,
    AuditModule,
    AuthModule,
    HealthModule,
    StaffModule,
    PatientsModule,
    VisitsModule,
    MastersModule,
    OptometryModule,
    ConsultationModule,
    CounsellingModule,
    BillingModule,
    OverviewModule,
  ],
})
export class AppModule {}
