import { Inject, Injectable } from '@nestjs/common';
import { allocateAdvance, findPaymentProblem, formatPaise, sumPaise } from '@eye-emr/shared';
import type { Bill, SaveBillInput } from '@eye-emr/shared';
import { AppError } from '../common/errors/app-error';
import { ClinicalVisitService } from '../visits/clinical-visit.service';
import type { LockedVisit } from '../visits/visit.repository';
import { netOf, toBillLine } from './bill-lines';
import { BillLock } from './bill-lock.service';
import { BillReader } from './bill-reader.service';
import { BILL_REPOSITORY } from './bill.repository';
import type { BillRecord, BillRepository, LineRecord } from './bill.repository';
import { RECEIPT_REPOSITORY } from './receipt.repository';
import type { ReceiptRepository } from './receipt.repository';
import { SeriesService } from './series.service';

@Injectable()
export class BillSavingService {
  constructor(
    @Inject(BILL_REPOSITORY) private readonly bills: BillRepository,
    @Inject(RECEIPT_REPOSITORY) private readonly receipts: ReceiptRepository,
    @Inject(BillLock) private readonly billLock: BillLock,
    @Inject(BillReader) private readonly reader: BillReader,
    @Inject(SeriesService) private readonly series: SeriesService,
    @Inject(ClinicalVisitService) private readonly clinicalVisit: ClinicalVisitService,
  ) {}

  async save(id: string, { version }: SaveBillInput, userId: string): Promise<Bill> {
    await this.billLock.withDraft(id, version, async ({ bill, visit }) => {
      const lines = await this.bills.listLines(id);
      assertBillable(lines);
      await this.assertPackageConfirmed(lines);
      const netPaise = netOf(lines);
      const adjustedPaise = await this.useAdvance(bill, netPaise, userId);
      const payablePaise = netPaise - adjustedPaise;
      assertPaid(await this.bills.listPayments(id), payablePaise);
      const number = await this.series.nextNumber('bill');
      const amounts = { number, netPaise, adjustedPaise, payablePaise };
      await this.bills.finalize(bill, amounts, userId);
      await this.clinicalVisit.record(
        { entity: 'bill', entityId: id, action: 'SAVE', before: bill, after: amounts },
        userId,
      );
      await this.finishVisit(visit, userId);
    });
    return this.reader.get(id);
  }

  private async useAdvance(bill: BillRecord, netPaise: number, userId: string): Promise<number> {
    if (!bill.autoAdjustAdvance) {
      return 0;
    }
    const receipts = await this.receipts.lockAvailable(bill.patientId);
    const uses = allocateAdvance(receipts, netPaise);
    await this.receipts.use(bill.id, uses, userId);
    return sumPaise(uses.map((use) => use.amountPaise));
  }

  private async assertPackageConfirmed(lines: readonly LineRecord[]): Promise<void> {
    const bookingId = lines.find((line) => line.sourceBookingId)?.sourceBookingId;
    if (bookingId && (await this.bills.findBookingStatus(bookingId)) !== 'CONFIRMED') {
      throw new AppError('CONFLICT', 'The surgery is no longer booked. Remove the package first.');
    }
  }

  private async finishVisit(visit: LockedVisit, userId: string): Promise<void> {
    if (visit.stage !== 'BILLING') {
      return;
    }
    const orders = await this.bills.listOrdersNot('SAVED', visit.id);
    const booked = await this.bills.findPackageNot('SAVED', visit.id);
    if (orders.length === 0 && !booked) {
      await this.clinicalVisit.moveTo(visit, 'DONE', userId);
    }
  }
}

function assertBillable(lines: readonly LineRecord[]): void {
  if (lines.length === 0) {
    throw new AppError('VALIDATION_FAILED', 'Add at least one service');
  }
  const blocked = lines.map(toBillLine).find((line) => line.needsApproval);
  if (blocked) {
    throw new AppError(
      'VALIDATION_FAILED',
      `The discount on ${blocked.serviceName} is above the limit and needs approval`,
    );
  }
}

function assertPaid(payments: Bill['payments'], payablePaise: number): void {
  const problem = findPaymentProblem(payments, payablePaise);
  if (problem === 'MULTIPLE_CARD_ROWS') {
    throw new AppError('VALIDATION_FAILED', 'Only one card payment is allowed');
  }
  if (problem) {
    const paid = formatPaise(sumPaise(payments.map((payment) => payment.amountPaise)));
    throw new AppError(
      'VALIDATION_FAILED',
      `Payments add up to ${paid} but ${formatPaise(payablePaise)} is payable`,
    );
  }
}
