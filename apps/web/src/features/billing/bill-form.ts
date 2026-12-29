import { findPaymentProblem, formatPaise, priceLine, sumPaise } from '@eye-emr/shared';
import type { Bill, BillLine, Eye, PayMode, ServiceItem, UpdateBillInput } from '@eye-emr/shared';
import { formatRupees, parseRupees } from './rupees';

export interface PaymentForm {
  readonly key: number;
  readonly payMode: PayMode;
  readonly amount: string;
  readonly reference: string;
}

export type FormLine = Pick<
  BillLine,
  'serviceId' | 'serviceName' | 'eye' | 'quantity' | 'ratePaise' | 'maxDiscountBps' | 'discountBps'
>;

export interface BillForm {
  readonly bedCategory: Bill['bedCategory'];
  readonly autoAdjustAdvance: boolean;
  readonly lines: readonly FormLine[];
  readonly payments: readonly PaymentForm[];
}

export type ChangeBill = (change: Partial<BillForm>) => void;

export const toForm = (bill: Bill): BillForm => ({
  bedCategory: bill.bedCategory,
  autoAdjustAdvance: bill.autoAdjustAdvance,
  lines: bill.lines,
  payments: bill.payments.map((payment, key) => ({
    key,
    payMode: payment.payMode,
    amount: formatRupees(payment.amountPaise),
    reference: payment.reference ?? '',
  })),
});

export const toFormLine = (
  service: ServiceItem,
  eye: Eye | null,
  bedCategory: Bill['bedCategory'],
): FormLine => ({
  serviceId: service.id,
  serviceName: service.name,
  eye,
  quantity: 1,
  ratePaise: service.ratesPaise[bedCategory],
  maxDiscountBps: service.maxDiscountBps,
  discountBps: 0,
});

const paidRows = (form: BillForm) =>
  form.payments
    .map(({ payMode, amount, reference }) => ({
      payMode,
      amountPaise: parseRupees(amount),
      ...(reference.trim() && { reference: reference.trim() }),
    }))
    .filter((row) => row.amountPaise > 0);

export const toInput = (form: BillForm, version: number): UpdateBillInput => ({
  bedCategory: form.bedCategory,
  autoAdjustAdvance: form.autoAdjustAdvance,
  lines: form.lines.map(({ serviceId, eye, quantity, discountBps }) => ({
    serviceId,
    quantity,
    discountBps,
    ...(eye && { eye }),
  })),
  payments: paidRows(form),
  version,
});

export interface BillTotals {
  readonly netPaise: number;
  readonly adjustedPaise: number;
  readonly payablePaise: number;
  readonly paidPaise: number;
}

export function totalsOf(form: BillForm, depositedPaise: number): BillTotals {
  const netPaise = sumPaise(form.lines.map((line) => priceLine(line).netPaise));
  const adjustedPaise = form.autoAdjustAdvance ? Math.min(depositedPaise, netPaise) : 0;
  const paidPaise = sumPaise(paidRows(form).map((row) => row.amountPaise));
  return { netPaise, adjustedPaise, payablePaise: netPaise - adjustedPaise, paidPaise };
}

export function findSaveProblem(form: BillForm, totals: BillTotals): string | undefined {
  if (form.lines.length === 0) {
    return 'Add at least one service.';
  }
  if (form.lines.some((line) => priceLine(line).needsApproval)) {
    return 'Pending approval: a discount is above its limit. You can still save a draft.';
  }
  const problem = findPaymentProblem(paidRows(form), totals.payablePaise);
  if (problem === 'MULTIPLE_CARD_ROWS') {
    return 'Only one card payment is allowed.';
  }
  return (
    problem &&
    `Payments add up to ${formatPaise(totals.paidPaise)} but ${formatPaise(totals.payablePaise)} is payable.`
  );
}
