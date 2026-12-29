import { Module } from '@nestjs/common';
import { MastersModule } from '../masters/masters.module';
import { PatientsModule } from '../patients/patients.module';
import { VisitsModule } from '../visits/visits.module';
import { ConsultationReader } from './consultation-reader.service';
import { ConsultationController } from './consultation.controller';
import { CONSULTATION_REPOSITORY } from './consultation.repository';
import { ConsultationService } from './consultation.service';
import { DrizzleConsultationRepository } from './drizzle-consultation.repository';
import { SigningService } from './signing.service';

@Module({
  imports: [MastersModule, PatientsModule, VisitsModule],
  controllers: [ConsultationController],
  providers: [
    ConsultationReader,
    ConsultationService,
    SigningService,
    { provide: CONSULTATION_REPOSITORY, useClass: DrizzleConsultationRepository },
  ],
  exports: [ConsultationReader],
})
export class ConsultationModule {}
