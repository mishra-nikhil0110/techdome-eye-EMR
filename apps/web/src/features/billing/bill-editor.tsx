'use client';

import type { Bill, UpdateBillInput } from '@eye-emr/shared';
import { useState } from 'react';
import { Button } from '@/components/button';
import { ChoiceSelect } from '@/features/counselling/choice-select';
import { BED_LABELS } from '@/features/counselling/labels';
import { findSaveProblem, toForm, toInput, totalsOf } from './bill-form';
import type { BillStep } from './billing-api';
import { LinesCard } from './lines-card';
import { PaymentCard } from './payment-card';

interface BillEditorProps {
  readonly bill: Bill;
  readonly isBusy: boolean;
  readonly onStep: (step: BillStep, body: UpdateBillInput) => void;
  readonly onDiscard: () => void;
}

export function BillEditor({ bill, isBusy, onStep, onDiscard }: BillEditorProps) {
  const [form, setForm] = useState(() => toForm(bill));
  const [hasTried, setHasTried] = useState(false);
  const totals = totalsOf(form, bill.depositedPaise);
  const problem = findSaveProblem(form, totals);

  const change = (next: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...next }));
  };
  const run = (step: BillStep, next = form) => {
    onStep(step, toInput(next, bill.version));
  };
  const save = () => {
    setHasTried(true);
    if (!problem) {
      run('save');
    }
  };

  return (
    <div className="space-y-5">
      <div className="w-56">
        <ChoiceSelect
          label="Bed category"
          labels={BED_LABELS}
          value={form.bedCategory}
          onChange={(bedCategory) => {
            if (bedCategory) {
              change({ bedCategory });
              run('draft', { ...form, bedCategory });
            }
          }}
        />
      </div>
      <LinesCard form={form} isBusy={isBusy} onChange={change} onPull={run} />
      <PaymentCard
        form={form}
        totals={totals}
        depositedPaise={bill.depositedPaise}
        onChange={change}
      />
      <SaveProblem problem={problem} isUrgent={hasTried} />
      <div className="flex gap-3">
        <Button disabled={isBusy} onClick={save}>
          Save bill
        </Button>
        <Button
          variant="secondary"
          disabled={isBusy}
          onClick={() => {
            run('draft');
          }}
        >
          Save as draft
        </Button>
        <Button variant="secondary" disabled={isBusy} onClick={onDiscard}>
          Discard draft
        </Button>
      </div>
    </div>
  );
}

interface SaveProblemProps {
  readonly problem: string | undefined;
  readonly isUrgent: boolean;
}

function SaveProblem({ problem, isUrgent }: SaveProblemProps) {
  if (!problem) {
    return null;
  }
  return isUrgent ? (
    <p role="alert" className="font-semibold text-allergy">
      {problem}
    </p>
  ) : (
    <p className="text-muted">{problem}</p>
  );
}
