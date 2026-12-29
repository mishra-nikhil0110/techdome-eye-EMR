import { Inject, Injectable } from '@nestjs/common';
import type { AddAllergyInput, AddHistoryInput } from '@eye-emr/shared';
import { AUDIT_REPOSITORY } from '../audit/audit.repository';
import type { AuditEntry, AuditRepository } from '../audit/audit.repository';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { UNIT_OF_WORK } from '../database/unit-of-work';
import type { UnitOfWork } from '../database/unit-of-work';
import { MasterService } from '../masters/master.service';
import { MEDICAL_RECORD_REPOSITORY } from './medical-record.repository';
import type { MedicalRecordRepository } from './medical-record.repository';

type RecordChange = Omit<AuditEntry, 'at' | 'userId'>;

@Injectable()
export class MedicalRecordService {
  constructor(
    @Inject(MEDICAL_RECORD_REPOSITORY) private readonly records: MedicalRecordRepository,
    @Inject(MasterService) private readonly masterService: MasterService,
    @Inject(AUDIT_REPOSITORY) private readonly audit: AuditRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async addAllergy(patientId: string, input: AddAllergyInput, userId: string): Promise<void> {
    await this.masterService.requireSalt(input.saltId);
    await this.change(patientId, userId, async () => {
      const id = requireAdded(await this.records.addAllergy(patientId, input, userId));
      await this.records.setNoKnownAllergies(patientId, false, userId);
      return { entity: 'patient_allergy', entityId: id, action: 'ADD', after: input };
    });
  }

  async addHistory(patientId: string, input: AddHistoryInput, userId: string): Promise<void> {
    await this.change(patientId, userId, async () => {
      const id = requireAdded(await this.records.addHistory(patientId, input, userId));
      return { entity: 'patient_history', entityId: id, action: 'ADD', after: input };
    });
  }

  async removeAllergy(patientId: string, id: string, userId: string): Promise<void> {
    await this.change(patientId, userId, async () => {
      requireRemoved(await this.records.removeAllergy(patientId, id, userId));
      return { entity: 'patient_allergy', entityId: id, action: 'REMOVE' };
    });
  }

  async removeHistory(patientId: string, id: string, userId: string): Promise<void> {
    await this.change(patientId, userId, async () => {
      requireRemoved(await this.records.removeHistory(patientId, id, userId));
      return { entity: 'patient_history', entityId: id, action: 'REMOVE' };
    });
  }

  async setNoKnownAllergies(patientId: string, value: boolean, userId: string): Promise<void> {
    await this.change(patientId, userId, async () => {
      const allergies = value ? await this.records.listAllergies(patientId) : [];
      if (allergies.length > 0) {
        throw new AppError('CONFLICT', 'Remove the recorded allergies first');
      }
      await this.records.setNoKnownAllergies(patientId, value, userId);
      return {
        entity: 'patient',
        entityId: patientId,
        action: 'SET_NO_KNOWN_ALLERGIES',
        after: { value },
      };
    });
  }

  private change(
    patientId: string,
    userId: string,
    work: () => Promise<RecordChange>,
  ): Promise<void> {
    return this.unitOfWork.run(async () => {
      if (!(await this.records.lockPatient(patientId))) {
        throw new AppError('NOT_FOUND', 'Patient not found');
      }
      const change = await work();
      await this.audit.record({ ...change, userId, at: this.clock.now() });
    });
  }
}

function requireAdded(id: string | undefined): string {
  if (!id) {
    throw new AppError('CONFLICT', 'This is already recorded');
  }
  return id;
}

function requireRemoved(isRemoved: boolean): void {
  if (!isRemoved) {
    throw new AppError('NOT_FOUND', 'This entry was already removed');
  }
}
