'use client';

import { addDuration, DURATION_UNITS, hospitalDate, reviewInputSchema } from '@eye-emr/shared';
import type { ReviewInput } from '@eye-emr/shared';
import { useState } from 'react';
import { ChoiceGroup } from '@/components/choice-group';
import { TextField } from '@/components/text-field';
import { useAutoSaver } from '@/features/autosave/save-center';
import { saveReview } from '@/features/consultation/consultation-api';
import type { ConsultationProps } from '@/features/consultation/consultation-api';
import { formatDate } from '@/lib/format';
import { ConsoleCard } from './console-card';

const UNIT_LABELS = { D: 'Days', W: 'Weeks', M: 'Months', Y: 'Years' } as const;

export function ReviewCard({ visitId, consultation }: ConsultationProps) {
  const [amount, setAmount] = useState(String(consultation.review.value));
  const [unit, setUnit] = useState(consultation.review.unit);
  const saver = useAutoSaver<ReviewInput>('review', 0, async (input, version) => {
    await saveReview(visitId, input);
    return version;
  });
  const review = reviewInputSchema.safeParse({ value: Number(amount), unit });

  const change = (nextAmount: string, nextUnit: ReviewInput['unit']) => {
    setAmount(nextAmount);
    setUnit(nextUnit);
    const next = reviewInputSchema.safeParse({ value: Number(nextAmount), unit: nextUnit });
    if (next.success) {
      saver.queue(next.data);
    }
  };

  return (
    <ConsoleCard title="Review">
      <div className="flex items-end gap-5">
        <div className="w-20">
          <TextField
            label="After"
            inputMode="numeric"
            maxLength={3}
            value={amount}
            onChange={(event) => {
              change(event.target.value.replaceAll(/\D/g, ''), unit);
            }}
          />
        </div>
        <ChoiceGroup
          label="Unit"
          options={DURATION_UNITS}
          labels={UNIT_LABELS}
          value={unit}
          onChange={(next) => {
            change(amount, next);
          }}
        />
        <p className="pb-2 font-medium">
          {review.success
            ? formatDate(addDuration(hospitalDate(new Date()), review.data))
            : 'Enter a number from 1 to 365'}
        </p>
      </div>
    </ConsoleCard>
  );
}
