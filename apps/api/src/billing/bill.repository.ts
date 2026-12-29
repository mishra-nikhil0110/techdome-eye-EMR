import type { Bill, BillLine, BookingStatus, UpdateBillInput, VisitBilling } from '@eye-emr/shared';

export const BILL_REPOSITORY = Symbol('BILL_REPOSITORY');

export type LineRecord = Omit<BillLine, 'netPaise' | 'needsApproval' | 'source'> & {
  readonly sourceOrderId: string | null;
  readonly sourceBookingId: string | null;
};

export interface BillRecord extends Pick<
  Bill,
  | 'id'
  | 'visitId'
  | 'number'
  | 'status'
  | 'bedCategory'
  | 'autoAdjustAdvance'
  | 'netPaise'
  | 'adjustedPaise'
  | 'payablePaise'
  | 'savedAt'
  | 'version'
> {
  readonly patientId: string;
}

export interface NewBill extends Pick<Bill, 'visitId' | 'bedCategory'> {
  readonly patientId: string;
  readonly doctorId: string;
}

export interface DraftWrite {
  readonly bill: BillRecord;
  readonly settings: Pick<UpdateBillInput, 'bedCategory' | 'autoAdjustAdvance'>;
  readonly before: readonly LineRecord[];
  readonly after: readonly LineRecord[];
  readonly payments?: UpdateBillInput['payments'];
}

export interface FinalAmounts extends Pick<Bill, 'netPaise' | 'adjustedPaise' | 'payablePaise'> {
  readonly number: string;
}

export interface UnbilledOrder {
  readonly orderId: string;
  readonly serviceId: string;
  readonly serviceName: string;
  readonly eye: BillLine['eye'];
}

export interface PackageItem extends Pick<BillLine, 'serviceId' | 'eye' | 'discountBps'> {
  readonly serviceName: string;
}

export interface BookedPackage {
  readonly bookingId: string;
  readonly bedCategory: Bill['bedCategory'];
  readonly items: readonly PackageItem[];
}

export type BillingProgress = 'DRAFTED' | 'SAVED';

export interface BillRepository {
  create(bill: NewBill, authorId: string): Promise<string>;
  find(id: string): Promise<BillRecord | undefined>;
  lock(id: string): Promise<BillRecord | undefined>;
  listByVisit(visitId: string): Promise<VisitBilling['bills']>;
  listLines(billId: string): Promise<LineRecord[]>;
  listPayments(billId: string): Promise<Bill['payments']>;
  saveDraft(write: DraftWrite, authorId: string): Promise<void>;
  finalize(bill: BillRecord, amounts: FinalAmounts, authorId: string): Promise<void>;
  discard(id: string, authorId: string): Promise<void>;
  listOrdersNot(progress: BillingProgress, visitId: string): Promise<UnbilledOrder[]>;
  findPackageNot(progress: BillingProgress, visitId: string): Promise<BookedPackage | undefined>;
  findBookingStatus(bookingId: string): Promise<BookingStatus | undefined>;
}
