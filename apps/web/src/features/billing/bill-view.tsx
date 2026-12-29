'use client';

import { ErrorNotice } from '@/components/error-notice';
import { BillEditor } from './bill-editor';
import { useBill, useBillStep, useDiscardBill } from './billing-api';
import { SavedBill } from './saved-bill';

interface BillViewProps {
  readonly billId: string;
  readonly onDiscarded: () => void;
}

export function BillView({ billId, onDiscarded }: BillViewProps) {
  const bill = useBill(billId);
  const step = useBillStep(billId);
  const discard = useDiscardBill(billId);
  if (!bill.data) {
    return bill.error ? (
      <ErrorNotice error={bill.error} />
    ) : (
      <p className="text-muted">Loading the bill...</p>
    );
  }
  if (bill.data.status !== 'DRAFT') {
    return <SavedBill bill={bill.data} />;
  }
  return (
    <div className="space-y-5">
      <ErrorNotice error={step.error ?? discard.error} />
      {step.data && (
        <p role="status" className="rounded-md bg-accent-soft px-3 py-2">
          {step.data}
        </p>
      )}
      <BillEditor
        key={bill.data.version}
        bill={bill.data}
        isBusy={step.isPending || discard.isPending}
        onStep={(name, body) => {
          step.mutate({ step: name, body });
        }}
        onDiscard={() => {
          discard.mutate(undefined, { onSuccess: onDiscarded });
        }}
      />
    </div>
  );
}
