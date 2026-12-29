'use client';

import { BOOKING_FIELD_LABELS, hospitalDate } from '@eye-emr/shared';
import type { BookingPlan } from '@eye-emr/shared';
import { useState } from 'react';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { estimateFor, findBlockers, toForm, toInput } from './booking-form';
import type { Blockers, BookingForm } from './booking-form';
import { useBookingAction } from './counselling-api';
import type { BookingAction } from './counselling-api';
import { DecisionBar } from './decision-form';
import type { Decision, DecisionKind } from './decision-form';
import { EstimateCard } from './estimate-card';
import { PlanCard } from './plan-card';

interface BookingEditorProps {
  readonly visitId: string;
  readonly plan: BookingPlan;
}

export function BookingEditor({ visitId, plan }: BookingEditorProps) {
  const [form, setForm] = useState(() => toForm(plan));
  const [hasTried, setHasTried] = useState(false);
  const action = useBookingAction(visitId);
  const today = hospitalDate(new Date());
  const version = plan.booking?.version ?? 0;
  const estimate = estimateFor(plan.package, form);
  const blockers = findBlockers(form, estimate.needsApproval, today);
  const blockerText = describeBlockers(blockers);

  const change = (next: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...next }));
  };
  const confirm = () => {
    setHasTried(true);
    if (!blockerText) {
      action.mutate({ type: 'confirm', body: toInput(form, version) });
    }
  };
  return (
    <div className="space-y-5">
      <PlanCard form={form} today={today} isPast={blockers.isPast} onChange={change} />
      <EstimateCard packageItem={plan.package} form={form} estimate={estimate} onChange={change} />
      <ErrorNotice error={action.error} />
      <div className="flex items-center gap-5">
        <Button disabled={action.isPending || blockers.needsApproval} onClick={confirm}>
          Confirm booking
        </Button>
        {blockerText && (
          <p
            role={hasTried ? 'alert' : undefined}
            className={hasTried ? 'font-semibold text-allergy' : 'text-muted'}
          >
            {blockerText}
          </p>
        )}
      </div>
      <DecisionBar
        kinds={decisionsFor(plan)}
        today={today}
        isSaving={action.isPending}
        onDecide={(decision) => {
          action.mutate(toAction(decision, form, version));
        }}
      />
    </div>
  );
}

function describeBlockers({ missing, isPast, needsApproval }: Blockers): string {
  const labels = missing.map((field) => BOOKING_FIELD_LABELS[field]);
  return [
    labels.length > 0 && `Missing: ${labels.join(', ')}.`,
    isPast && 'The surgery date is in the past.',
    needsApproval && 'The discount needs approval.',
  ]
    .filter(Boolean)
    .join(' ');
}

function toAction(
  { kind, reason, followUpDate }: Decision,
  form: BookingForm,
  version: number,
): BookingAction {
  switch (kind) {
    case 'pending':
      return { type: kind, body: { ...toInput(form, version), followUpDate } };
    case 'postpone':
      return { type: kind, body: { reason, version, ...(followUpDate && { followUpDate }) } };
    case 'cancel':
      return { type: kind, body: { reason, version } };
  }
}

const decisionsFor = ({ booking }: BookingPlan): readonly DecisionKind[] =>
  booking?.status === 'POSTPONED' ? ['pending', 'cancel'] : ['pending', 'postpone', 'cancel'];
