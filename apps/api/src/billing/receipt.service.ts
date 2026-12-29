import { Inject, Injectable } from '@nestjs/common';
import type { CreateReceiptInput, Receipt } from '@eye-emr/shared';
import { AUDIT_REPOSITORY } from '../audit/audit.repository';
import type { AuditRepository } from '../audit/audit.repository';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { UNIT_OF_WORK } from '../database/unit-of-work';
import type { UnitOfWork } from '../database/unit-of-work';
import { PatientService } from '../patients/patient.service';
import { RECEIPT_REPOSITORY } from './receipt.repository';
import type { ReceiptRepository } from './receipt.repository';
import { SeriesService } from './series.service';

@Injectable()
export class ReceiptService {
  constructor(
    @Inject(RECEIPT_REPOSITORY) private readonly receipts: ReceiptRepository,
    @Inject(SeriesService) private readonly series: SeriesService,
    @Inject(PatientService) private readonly patientService: PatientService,
    @Inject(AUDIT_REPOSITORY) private readonly audit: AuditRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async create(input: CreateReceiptInput, userId: string): Promise<Receipt> {
    await this.patientService.get(input.patientId);
    return this.unitOfWork.run(async () => {
      const number = await this.series.nextNumber('receipt');
      const receipt = await this.receipts.create(input, number, userId);
      await this.audit.record({
        entity: 'advance_receipt',
        entityId: receipt.id,
        action: 'CREATE',
        after: { ...input, number },
        userId,
        at: this.clock.now(),
      });
      return receipt;
    });
  }
}
