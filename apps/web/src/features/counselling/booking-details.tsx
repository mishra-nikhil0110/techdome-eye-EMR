'use client';

import { formatPaise, hospitalDate } from '@eye-emr/shared';
import type { Booking, BookingPlan } from '@eye-emr/shared';
import type { ReactNode } from 'react';
import { ErrorNotice } from '@/components/error-notice';
import { EyeTag } from '@/components/eye-tag';
import { ConsoleCard } from '@/features/doctor/console-card';
import { formatDate } from '@/lib/format';
import { estimateFor, toForm } from './booking-form';
import { useBookingAction, useSurgeons } from './counselling-api';
import { DecisionBar } from './decision-form';
import { ANAESTHESIA_LABELS, BED_LABELS, OPERATION_LABELS, PAYOR_LABELS } from './labels';

interface BookingDetailsProps {
  readonly visitId: string;
  readonly plan: BookingPlan;
  readonly booking: Booking;
}

export function BookingDetails({ visitId, plan, booking }: BookingDetailsProps) {
  const action = useBookingAction(visitId);
  if (booking.status === 'CANCELLED') {
    return (
      <ConsoleCard title="Surgery cancelled">
        <p>{booking.statusReason}</p>
      </ConsoleCard>
    );
  }
  return (
    <div className="space-y-5">
      <ConsoleCard title="Surgery booked">
        <BookedFacts plan={plan} booking={booking} />
        <p className="text-muted">The package is ready to bill.</p>
      </ConsoleCard>
      <ErrorNotice error={action.error} />
      <DecisionBar
        kinds={['postpone', 'cancel']}
        today={hospitalDate(new Date())}
        isSaving={action.isPending}
        onDecide={({ kind, reason, followUpDate }) => {
          const body = { reason, version: booking.version };
          if (kind === 'cancel') {
            action.mutate({ type: 'cancel', body });
          } else {
            action.mutate({
              type: 'postpone',
              body: { ...body, ...(followUpDate && { followUpDate }) },
            });
          }
        }}
      />
    </div>
  );
}

function BookedFacts({ plan, booking }: Pick<BookingDetailsProps, 'plan' | 'booking'>) {
  const surgeons = useSurgeons();
  const surgeon = surgeons.data?.find((item) => item.id === booking.surgeonId);
  const estimate = estimateFor(plan.package, toForm(plan));
  const { surgeryDate, operationType, anaesthesia, bedCategory, payor } = booking;
  return (
    <dl className="grid grid-cols-3 gap-x-6 gap-y-4">
      <Fact label="Surgery">
        {plan.package.name} <EyeTag eye={booking.eye} />
      </Fact>
      <Fact label="When">
        {surgeryDate && formatDate(surgeryDate)}, {booking.slotStart}
      </Fact>
      <Fact label="Theatre">{booking.theatre}</Fact>
      <Fact label="Surgeon">{surgeon?.displayName}</Fact>
      <Fact label="Operation type">{operationType && OPERATION_LABELS[operationType]}</Fact>
      <Fact label="Anaesthesia">{anaesthesia && ANAESTHESIA_LABELS[anaesthesia]}</Fact>
      <Fact label="Bed category">{bedCategory && BED_LABELS[bedCategory]}</Fact>
      <Fact label="Payor">{payor && PAYOR_LABELS[payor]}</Fact>
      <Fact label="Net amount">{formatPaise(estimate.netPaise)}</Fact>
    </dl>
  );
}

function Fact({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
