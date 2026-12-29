import { Module } from '@nestjs/common';
import { DrizzlePatientRepository } from './drizzle-patient.repository';
import { PatientController } from './patient.controller';
import { PATIENT_REPOSITORY } from './patient.repository';
import { PatientService } from './patient.service';

@Module({
  controllers: [PatientController],
  providers: [PatientService, { provide: PATIENT_REPOSITORY, useClass: DrizzlePatientRepository }],
  exports: [PatientService],
})
export class PatientsModule {}
