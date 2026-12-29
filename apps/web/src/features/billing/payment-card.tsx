'use client';

import { formatPaise } from '@eye-emr/shared';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ConsoleCard } from '@/features/doctor/console-card';
import { AmountField } from './amount-field';
import type { BillForm, BillTotals, ChangeBill, PaymentForm } from './bill-form';
import { PayModeSelect } from './pay-mode-select';
import { formatRupees } from './rupees';
import { Totals } from './totals';

interface PaymentCardProps {
  readonly form: BillForm;
  readonly totals: BillTotals;
  readonly depositedPaise: number;
  readonly onChange: ChangeBill;
}

export function PaymentCard({ form, totals, depositedPaise, onChange }: PaymentCardProps) {
  const { payments } = form;
  const remainingPaise = Math.max(0, totals.payablePaise - totals.paidPaise);
  const addPayment = () => {
    const key = Math.max(-1, ...payments.map((payment) => payment.key)) + 1;
    const amount = remainingPaise > 0 ? formatRupees(remainingPaise) : '';
    const payMode = payments.length === 0 ? 'CASH' : 'UPI';
    onChange({ payments: [...payments, { key, payMode, amount, reference: '' }] });
  };
  return (
    <ConsoleCard title="Payment">
      <label className="flex min-h-9 w-fit items-center gap-3">
        <input
          type="checkbox"
          className="size-5 accent-accent"
          checked={form.autoAdjustAdvance}
          onChange={(event) => {
            onChange({ autoAdjustAdvance: event.target.checked });
          }}
        />
        Auto adjust advance ({formatPaise(depositedPaise)} deposited)
      </label>
      <Totals {...totals} />
      {payments.map((payment) => (
        <PaymentRow
          key={payment.key}
          payment={payment}
          isCardTaken={payments.some((row) => row.payMode === 'CARD' && row.key !== payment.key)}
          onChange={(change) => {
            onChange({
              payments: payments.map((row) =>
                row.key === payment.key ? { ...row, ...change } : row,
              ),
            });
          }}
          onRemove={() => {
            onChange({ payments: payments.filter((row) => row.key !== payment.key) });
          }}
        />
      ))}
      <Button variant="secondary" onClick={addPayment}>
        Add payment
      </Button>
    </ConsoleCard>
  );
}

interface PaymentRowProps {
  readonly payment: PaymentForm;
  readonly isCardTaken: boolean;
  readonly onChange: (change: Partial<PaymentForm>) => void;
  readonly onRemove: () => void;
}

function PaymentRow({ payment, isCardTaken, onChange, onRemove }: PaymentRowProps) {
  return (
    <div className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-4">
      <PayModeSelect
        value={payment.payMode}
        isCardTaken={isCardTaken}
        onChange={(payMode) => {
          onChange({ payMode });
        }}
      />
      <AmountField
        label="Amount"
        value={payment.amount}
        onChange={(amount) => {
          onChange({ amount });
        }}
      />
      <TextField
        label="Reference (optional)"
        maxLength={60}
        value={payment.reference}
        onChange={(event) => {
          onChange({ reference: event.target.value });
        }}
      />
      <button type="button" className="min-h-10 text-sm text-muted underline" onClick={onRemove}>
        Remove
      </button>
    </div>
  );
}
