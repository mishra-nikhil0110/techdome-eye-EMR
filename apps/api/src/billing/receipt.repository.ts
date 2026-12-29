import type { AdvanceBalance, AdvanceUse, CreateReceiptInput, Receipt } from '@eye-emr/shared';

export const RECEIPT_REPOSITORY = Symbol('RECEIPT_REPOSITORY');
export const SERIES_REPOSITORY = Symbol('SERIES_REPOSITORY');

export interface SeriesRepository {
  next(series: string, financialYear: string): Promise<number>;
}

export interface ReceiptRepository {
  create(input: CreateReceiptInput, number: string, authorId: string): Promise<Receipt>;
  listByPatient(patientId: string): Promise<Receipt[]>;
  sumAvailable(patientId: string): Promise<number>;
  lockAvailable(patientId: string): Promise<AdvanceBalance[]>;
  use(billId: string, uses: readonly AdvanceUse[], authorId: string): Promise<void>;
}
