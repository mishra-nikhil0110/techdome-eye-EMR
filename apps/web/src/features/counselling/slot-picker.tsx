'use client';

import type { OtSlot } from '@eye-emr/shared';
import { ErrorNotice } from '@/components/error-notice';
import type { BookingForm, ChangeBooking } from './booking-form';
import { useSlots } from './counselling-api';

interface SlotPickerProps {
  readonly form: BookingForm;
  readonly onChange: ChangeBooking;
}

export function SlotPicker({ form, onChange }: SlotPickerProps) {
  const slots = useSlots(form.surgeryDate);
  const theatres = [...new Set(slots.data?.map((slot) => slot.theatre))];
  return (
    <div>
      <h3 className="mb-2 font-medium">Theatre and slot</h3>
      <ErrorNotice error={slots.error} />
      {!form.surgeryDate && <p className="text-muted">Choose a date to see the slots.</p>}
      <div className="space-y-2">
        {theatres.map((theatre) => (
          <div key={theatre} className="flex items-center gap-2">
            <span className="w-14 font-medium">{theatre}</span>
            {slots.data
              ?.filter((slot) => slot.theatre === theatre)
              .map((slot) => (
                <SlotButton
                  key={slot.startTime}
                  slot={slot}
                  isChosen={form.theatre === theatre && form.slotStart === slot.startTime}
                  onChoose={() => {
                    onChange({ theatre, slotStart: slot.startTime });
                  }}
                />
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

interface SlotButtonProps {
  readonly slot: OtSlot;
  readonly isChosen: boolean;
  readonly onChoose: () => void;
}

function SlotButton({ slot, isChosen, onChoose }: SlotButtonProps) {
  return (
    <button
      type="button"
      disabled={slot.isTaken}
      aria-pressed={isChosen}
      aria-label={`${slot.theatre} ${slot.startTime}${slot.isTaken ? ', taken' : ''}`}
      className="min-h-9 rounded-md border border-control bg-surface px-3 hover:bg-accent-soft disabled:border-line disabled:bg-canvas disabled:text-muted disabled:line-through aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white"
      onClick={onChoose}
    >
      {slot.startTime}
    </button>
  );
}
