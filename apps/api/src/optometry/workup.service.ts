import { Inject, Injectable } from '@nestjs/common';
import { correctedIop } from '@eye-emr/shared';
import type { Workup } from '@eye-emr/shared';
import { MEDICAL_RECORD_REPOSITORY } from '../patients/medical-record.repository';
import type { MedicalRecordRepository } from '../patients/medical-record.repository';
import { PatientService } from '../patients/patient.service';
import { VisitService } from '../visits/visit.service';
import { OPTOMETRY_REPOSITORY } from './optometry.repository';
import type { IopRecord, OptometryRepository } from './optometry.repository';

@Injectable()
export class WorkupService {
  constructor(
    @Inject(VisitService) private readonly visitService: VisitService,
    @Inject(PatientService) private readonly patientService: PatientService,
    @Inject(MEDICAL_RECORD_REPOSITORY) private readonly records: MedicalRecordRepository,
    @Inject(OPTOMETRY_REPOSITORY) private readonly optometry: OptometryRepository,
  ) {}

  async get(visitId: string): Promise<Workup> {
    const visit = await this.visitService.get(visitId);
    const [record, findings] = await Promise.all([
      this.readPatient(visit.patientId),
      this.readFindings(visitId),
    ]);
    return { visit, ...record, ...findings };
  }

  private async readPatient(patientId: string) {
    const [patient, alerts, allergies, history] = await Promise.all([
      this.patientService.get(patientId),
      this.patientService.findAlerts(patientId),
      this.records.listAllergies(patientId),
      this.records.listHistory(patientId),
    ]);
    return {
      patient,
      noKnownDrugAllergies: alerts.noKnownDrugAllergies,
      allergies,
      history,
    };
  }

  private async readFindings(visitId: string) {
    const [complaints, vision, glassRx, iop] = await Promise.all([
      this.optometry.listComplaints(visitId),
      this.optometry.listVision(visitId),
      this.optometry.findGlassRx(visitId),
      this.optometry.listIop(visitId),
    ]);
    return { complaints, vision, glassRx: glassRx ?? null, iop: iop.map(withCorrection) };
  }
}

const withCorrection = (reading: IopRecord): Workup['iop'][number] => ({
  ...reading,
  correctedRe: correctedIop(reading.re, reading.cctRe),
  correctedLe: correctedIop(reading.le, reading.cctLe),
});
