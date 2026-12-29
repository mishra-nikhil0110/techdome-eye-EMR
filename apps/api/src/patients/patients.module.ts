import { Module } from '@nestjs/common';
import { MastersModule } from '../masters/masters.module';
import { DrizzleMedicalRecordRepository } from './drizzle-medical-record.repository';
import { DrizzlePatientRepository } from './drizzle-patient.repository';
import { MedicalRecordController } from './medical-record.controller';
import { MEDICAL_RECORD_REPOSITORY } from './medical-record.repository';
import { MedicalRecordService } from './medical-record.service';
import { PatientController } from './patient.controller';
import { PATIENT_REPOSITORY } from './patient.repository';
import { PatientService } from './patient.service';

@Module({
  imports: [MastersModule],
  controllers: [PatientController, MedicalRecordController],
  providers: [
    PatientService,
    MedicalRecordService,
    { provide: PATIENT_REPOSITORY, useClass: DrizzlePatientRepository },
    { provide: MEDICAL_RECORD_REPOSITORY, useClass: DrizzleMedicalRecordRepository },
  ],
  exports: [PatientService, MEDICAL_RECORD_REPOSITORY],
})
export class PatientsModule {}
