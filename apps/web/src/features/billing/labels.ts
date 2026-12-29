import type { PayMode, VisitBilling } from '@eye-emr/shared';

export const PAY_MODE_LABELS: Readonly<Record<PayMode, string>> = {
  CASH: 'Cash',
  UPI: 'UPI',
  CARD: 'Card',
  BANK_TRANSFER: 'Bank transfer',
};

export const billTitle = ({ number }: Pick<VisitBilling['bills'][number], 'number'>): string =>
  number ?? 'Draft bill';
