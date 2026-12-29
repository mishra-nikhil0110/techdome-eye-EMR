'use client';

import { EYES } from '@eye-emr/shared';
import { ChoiceGroup } from '@/components/choice-group';
import { SelectField, TextField } from '@/components/text-field';
import { ConsoleCard } from '@/features/doctor/console-card';
import type { BookingForm, ChangeBooking } from './booking-form';
import { ChoiceSelect } from './choice-select';
import { useSurgeons } from './counselling-api';
import { ANAESTHESIA_LABELS, BED_LABELS, OPERATION_LABELS, PAYOR_LABELS } from './labels';
import { SlotPicker } from './slot-picker';

interface PlanCardProps {
  readonly form: BookingForm;
  readonly today: string;
  readonly isPast: boolean;
  readonly onChange: ChangeBooking;
}

export function PlanCard({ form, today, isPast, onChange }: PlanCardProps) {
  return (
    <ConsoleCard title="Booking">
      <div className="grid grid-cols-3 gap-4">
        <SurgeonSelect form={form} onChange={onChange} />
        <TextField
          label="Surgery date"
          type="date"
          min={today}
          value={form.surgeryDate ?? ''}
          {...(isPast && { error: 'The date cannot be in the past' })}
          onChange={(event) => {
            onChange({ surgeryDate: event.target.value || null, theatre: null, slotStart: null });
          }}
        />
        <ChoiceSelect
          label="Operation type"
          labels={OPERATION_LABELS}
          value={form.operationType}
          onChange={(operationType) => {
            onChange({ operationType });
          }}
        />
        <ChoiceSelect
          label="Anaesthesia"
          labels={ANAESTHESIA_LABELS}
          value={form.anaesthesia}
          onChange={(anaesthesia) => {
            onChange({ anaesthesia });
          }}
        />
        <ChoiceSelect
          label="Bed category"
          labels={BED_LABELS}
          value={form.bedCategory}
          onChange={(bedCategory) => {
            onChange({ bedCategory });
          }}
        />
        <ChoiceSelect
          label="Payor"
          labels={PAYOR_LABELS}
          value={form.payor}
          onChange={(payor) => {
            onChange({ payor });
          }}
        />
      </div>
      <ChoiceGroup
        label="Eye"
        options={EYES}
        value={form.eye}
        onChange={(eye) => {
          onChange({ eye });
        }}
      />
      <SlotPicker form={form} onChange={onChange} />
    </ConsoleCard>
  );
}

function SurgeonSelect({ form, onChange }: Pick<PlanCardProps, 'form' | 'onChange'>) {
  const surgeons = useSurgeons();
  return (
    <SelectField
      label="Surgeon"
      value={form.surgeonId ?? ''}
      onChange={(event) => {
        onChange({ surgeonId: event.target.value || null });
      }}
    >
      <option value="">Choose</option>
      {surgeons.data?.map((surgeon) => (
        <option key={surgeon.id} value={surgeon.id}>
          {surgeon.displayName}
        </option>
      ))}
    </SelectField>
  );
}
