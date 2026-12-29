import type { PayMode } from '../enums';

const BPS_PER_WHOLE = 10_000;
const PAISE_PER_RUPEE = 100;

export interface PricedItem {
  readonly ratePaise: number;
  readonly quantity: number;
  readonly discountBps: number;
  readonly maxDiscountBps: number;
}

export interface LinePrice {
  readonly discountPaise: number;
  readonly netPaise: number;
  readonly needsApproval: boolean;
}

export interface AdvanceBalance {
  readonly id: string;
  readonly availablePaise: number;
}

export interface AdvanceUse {
  readonly receiptId: string;
  readonly amountPaise: number;
}

export interface PaymentRow {
  readonly payMode: PayMode;
  readonly amountPaise: number;
}

export type PaymentProblem = 'SUM_MISMATCH' | 'MULTIPLE_CARD_ROWS';

export function priceLine(item: PricedItem): LinePrice {
  const grossPaise = item.ratePaise * item.quantity;
  const discountPaise = Math.round((grossPaise * item.discountBps) / BPS_PER_WHOLE);
  return {
    discountPaise,
    netPaise: grossPaise - discountPaise,
    needsApproval: item.discountBps > item.maxDiscountBps,
  };
}

export function allocateAdvance(
  receipts: readonly AdvanceBalance[],
  netPaise: number,
): readonly AdvanceUse[] {
  let remaining = netPaise;
  const uses: AdvanceUse[] = [];
  for (const receipt of receipts) {
    const amountPaise = Math.min(receipt.availablePaise, remaining);
    if (amountPaise > 0) {
      uses.push({ receiptId: receipt.id, amountPaise });
      remaining -= amountPaise;
    }
  }
  return uses;
}

export function findPaymentProblem(
  rows: readonly PaymentRow[],
  payablePaise: number,
): PaymentProblem | undefined {
  if (rows.filter((row) => row.payMode === 'CARD').length > 1) {
    return 'MULTIPLE_CARD_ROWS';
  }
  return sumPaise(rows.map((row) => row.amountPaise)) === payablePaise ? undefined : 'SUM_MISMATCH';
}

export const sumPaise = (amounts: readonly number[]): number =>
  amounts.reduce((total, amount) => total + amount, 0);

const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatPaise = (amountPaise: number): string =>
  rupeeFormatter.format(amountPaise / PAISE_PER_RUPEE);
