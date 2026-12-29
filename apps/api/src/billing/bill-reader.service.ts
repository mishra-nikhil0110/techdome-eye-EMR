import { Inject, Injectable } from '@nestjs/common';
import { sumPaise } from '@eye-emr/shared';
import type { Bill, VisitBilling } from '@eye-emr/shared';
import { AppError } from '../common/errors/app-error';
import { PatientService } from '../patients/patient.service';
import { VisitService } from '../visits/visit.service';
import { netOf, toBillLine } from './bill-lines';
import { BILL_REPOSITORY } from './bill.repository';
import type { BillRecord, BillRepository } from './bill.repository';
import { RECEIPT_REPOSITORY } from './receipt.repository';
import type { ReceiptRepository } from './receipt.repository';

@Injectable()
export class BillReader {
  constructor(
    @Inject(BILL_REPOSITORY) private readonly bills: BillRepository,
    @Inject(RECEIPT_REPOSITORY) private readonly receipts: ReceiptRepository,
    @Inject(VisitService) private readonly visitService: VisitService,
    @Inject(PatientService) private readonly patientService: PatientService,
  ) {}

  async require(id: string): Promise<BillRecord> {
    const bill = await this.bills.find(id);
    if (!bill) {
      throw new AppError('NOT_FOUND', 'Bill not found');
    }
    return bill;
  }

  async get(id: string): Promise<Bill> {
    const { patientId, ...bill } = await this.require(id);
    const [records, payments, depositedPaise] = await Promise.all([
      this.bills.listLines(id),
      this.bills.listPayments(id),
      this.receipts.sumAvailable(patientId),
    ]);
    const lines = records.map(toBillLine);
    return {
      ...bill,
      ...(bill.status === 'DRAFT' && previewAmounts(bill, netOf(records), depositedPaise)),
      lines,
      payments,
      depositedPaise,
      needsApproval: lines.some((line) => line.needsApproval),
    };
  }

  async getVisitBilling(visitId: string): Promise<VisitBilling> {
    const visit = await this.visitService.get(visitId);
    const [patient, receipts, bills, toBill] = await Promise.all([
      this.patientService.get(visit.patientId),
      this.receipts.listByPatient(visit.patientId),
      this.bills.listByVisit(visitId),
      visit.signedAt ? this.listToBill(visitId) : [],
    ]);
    const depositedPaise = sumPaise(receipts.map((receipt) => receipt.availablePaise));
    return { patient, visit, receipts, bills, toBill, depositedPaise };
  }

  private async listToBill(visitId: string): Promise<string[]> {
    const [orders, booked] = await Promise.all([
      this.bills.listOrdersNot('SAVED', visitId),
      this.bills.findPackageNot('SAVED', visitId),
    ]);
    const packageName = booked?.items[0]?.serviceName;
    return [...orders.map((order) => order.serviceName), ...(packageName ? [packageName] : [])];
  }
}

function previewAmounts(
  { autoAdjustAdvance }: Pick<Bill, 'autoAdjustAdvance'>,
  netPaise: number,
  depositedPaise: number,
): Pick<Bill, 'netPaise' | 'adjustedPaise' | 'payablePaise'> {
  const adjustedPaise = autoAdjustAdvance ? Math.min(depositedPaise, netPaise) : 0;
  return { netPaise, adjustedPaise, payablePaise: netPaise - adjustedPaise };
}
