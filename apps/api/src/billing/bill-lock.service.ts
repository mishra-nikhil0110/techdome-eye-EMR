import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../common/errors/app-error';
import { ClinicalVisitService } from '../visits/clinical-visit.service';
import type { LockedVisit } from '../visits/visit.repository';
import { BillReader } from './bill-reader.service';
import { BILL_REPOSITORY } from './bill.repository';
import type { BillRecord, BillRepository } from './bill.repository';

export interface LockedDraft {
  readonly bill: BillRecord;
  readonly visit: LockedVisit;
}

@Injectable()
export class BillLock {
  constructor(
    @Inject(BILL_REPOSITORY) private readonly bills: BillRepository,
    @Inject(BillReader) private readonly reader: BillReader,
    @Inject(ClinicalVisitService) private readonly clinicalVisit: ClinicalVisitService,
  ) {}

  async withDraft<T>(
    billId: string,
    version: number | undefined,
    work: (draft: LockedDraft) => Promise<T>,
  ): Promise<T> {
    const { visitId } = await this.reader.require(billId);
    return this.clinicalVisit.withLock(visitId, async (visit) => {
      const bill = await this.bills.lock(billId);
      if (!bill) {
        throw new AppError('NOT_FOUND', 'Bill not found');
      }
      if (bill.status !== 'DRAFT') {
        throw new AppError('CONFLICT', 'A saved bill cannot be changed');
      }
      if (version !== undefined && version !== bill.version) {
        throw new AppError('CONFLICT', 'Someone else changed this bill. Reload to see it.');
      }
      return work({ bill, visit });
    });
  }
}
