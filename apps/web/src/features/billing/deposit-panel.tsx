'use client';

import { formatPaise } from '@eye-emr/shared';
import type { PayMode, VisitBilling } from '@eye-emr/shared';
import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { AmountField } from './amount-field';
import { useCreateReceipt } from './billing-api';
import { PAY_MODE_LABELS } from './labels';
import { PayModeSelect } from './pay-mode-select';
import { parseRupees } from './rupees';

export function DepositPanel({ billing }: Readonly<{ billing: VisitBilling }>) {
  return (
    <section className="space-y-4 rounded-lg border border-line bg-surface p-5">
      <h2 className="text-lg font-semibold">Advance</h2>
      <p>
        <span className="block text-sm text-muted">Deposited amount</span>
        <span className="text-xl font-semibold">{formatPaise(billing.depositedPaise)}</span>
      </p>
      {billing.receipts.length > 0 && (
        <ul className="space-y-2 border-t border-line pt-3">
          {billing.receipts.map((receipt) => (
            <li key={receipt.id}>
              <span className="flex justify-between font-medium">
                <span>{receipt.number}</span>
                <span>{formatPaise(receipt.amountPaise)}</span>
              </span>
              <span className="flex justify-between text-sm text-muted">
                <span>{PAY_MODE_LABELS[receipt.payMode]}</span>
                <span>{formatPaise(receipt.availablePaise)} left</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <ReceiptForm patientId={billing.patient.id} />
    </section>
  );
}

function ReceiptForm({ patientId }: Readonly<{ patientId: string }>) {
  const [amount, setAmount] = useState('');
  const [payMode, setPayMode] = useState<PayMode>('CASH');
  const receipt = useCreateReceipt();
  const amountPaise = parseRupees(amount);
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    receipt.mutate(
      { patientId, amountPaise, payMode },
      {
        onSuccess: () => {
          setAmount('');
        },
      },
    );
  };
  return (
    <form onSubmit={submit} className="space-y-3 border-t border-line pt-4">
      <AmountField label="Advance amount" value={amount} onChange={setAmount} />
      <PayModeSelect value={payMode} onChange={setPayMode} />
      <ErrorNotice error={receipt.error} />
      <Button type="submit" variant="secondary" disabled={receipt.isPending || amountPaise === 0}>
        Take advance
      </Button>
      {receipt.data && (
        <p role="status" className="font-medium">
          Receipt {receipt.data.number} saved.
        </p>
      )}
    </form>
  );
}
