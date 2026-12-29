'use client';

import type { AddMedicineInput, MedicineItem } from '@eye-emr/shared';
import { useState } from 'react';
import { TextField } from '@/components/text-field';
import type { Prescribed } from '@/features/consultation/consultation-api';
import { PickedItemForm } from './picked-item-form';

interface MedicineFormProps {
  readonly medicine: MedicineItem;
  readonly replacing: Prescribed | undefined;
  readonly isSaving: boolean;
  readonly onAdd: (input: AddMedicineInput) => void;
  readonly onCancel: () => void;
}

export function MedicineForm(props: MedicineFormProps) {
  const { medicine, replacing, isSaving, onAdd, onCancel } = props;
  const [dose, setDose] = useState(medicine.defaultDose);
  const [frequency, setFrequency] = useState(medicine.defaultFrequency);
  const [days, setDays] = useState(String(medicine.defaultDays));
  return (
    <PickedItemForm
      item={medicine}
      action={replacing ? 'Replace' : 'Add medicine'}
      isSaving={isSaving}
      {...(replacing?.eye && { initialEye: replacing.eye })}
      onCancel={onCancel}
      onSubmit={(eye) => {
        onAdd({
          medicineId: medicine.id,
          dose,
          frequency,
          days: Number(days),
          ...(eye && { eye }),
          ...(replacing && { replacesId: replacing.id }),
        });
      }}
    >
      <div className="w-28">
        <TextField
          label="Dose"
          required
          maxLength={60}
          value={dose}
          onChange={(event) => {
            setDose(event.target.value);
          }}
        />
      </div>
      <div className="w-24">
        <TextField
          label="Frequency"
          required
          maxLength={60}
          value={frequency}
          onChange={(event) => {
            setFrequency(event.target.value);
          }}
        />
      </div>
      <div className="w-20">
        <TextField
          label="Days"
          required
          inputMode="numeric"
          maxLength={3}
          value={days}
          onChange={(event) => {
            setDays(event.target.value.replaceAll(/\D/g, ''));
          }}
        />
      </div>
    </PickedItemForm>
  );
}
