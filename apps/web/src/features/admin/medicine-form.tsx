'use client';

import type { AdminMedicine } from '@eye-emr/shared';
import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { TextField } from '@/components/text-field';
import { fieldErrorsOf } from '@/lib/form-data';
import { useMedicines, useSaveMaster } from './admin-api';
import { CheckField } from './check-field';
import { FormActions } from './form-actions';
import { MasterEditor } from './master-editor';
import { SaltPicker } from './salt-picker';

const TEXT_FIELDS = [
  { key: 'name', label: 'Name' },
  { key: 'defaultDose', label: 'Usual dose' },
  { key: 'defaultFrequency', label: 'How often (OD, BD, TDS, QID, HS, SOS)' },
  { key: 'defaultDays', label: 'Days' },
] as const;

export function MedicineMaster() {
  return (
    <MasterEditor
      noun="medicine"
      list={useMedicines()}
      describe={(item) => item.salts.map((salt) => salt.name).join(', ')}
      renderForm={(item, close) => <MedicineForm medicine={item} onClose={close} />}
    />
  );
}

type NewMedicine = Omit<AdminMedicine, 'id' | 'isDefault' | 'defaultDays'>;

const EMPTY: NewMedicine = {
  name: '',
  defaultDose: '1 drop',
  defaultFrequency: '',
  salts: [],
  eyeRelated: true,
  isActive: true,
};

const toForm = (medicine: AdminMedicine | undefined) => {
  const source = medicine ?? EMPTY;
  return {
    name: source.name,
    defaultDose: source.defaultDose,
    defaultFrequency: source.defaultFrequency,
    defaultDays: String(medicine?.defaultDays ?? ''),
    salts: source.salts,
    eyeRelated: source.eyeRelated,
    isActive: source.isActive,
  };
};

interface MedicineFormProps {
  readonly medicine: AdminMedicine | undefined;
  readonly onClose: () => void;
}

function MedicineForm({ medicine, onClose }: MedicineFormProps) {
  const [form, setForm] = useState(() => toForm(medicine));
  const save = useSaveMaster('medicines', medicine?.id);
  const errors = fieldErrorsOf(save.error);
  const change = (next: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...next }));
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const { salts, defaultDays, ...rest } = form;
    const saltIds = salts.map((salt) => salt.id);
    save.mutate({ ...rest, saltIds, defaultDays: Number(defaultDays) }, { onSuccess: onClose });
  };
  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      {TEXT_FIELDS.map(({ key, label }) => (
        <TextField
          key={key}
          label={label}
          autoFocus={key === 'name'}
          inputMode={key === 'defaultDays' ? 'numeric' : 'text'}
          value={form[key]}
          {...(errors[key] && { error: errors[key] })}
          onChange={(event) => {
            change({ [key]: event.target.value });
          }}
        />
      ))}
      <SaltPicker
        salts={form.salts}
        onChange={(salts) => {
          change({ salts: [...salts] });
        }}
      />
      {errors.saltIds && <p className="text-sm text-allergy">{errors.saltIds}</p>}
      <CheckField
        label="Needs an eye"
        checked={form.eyeRelated}
        onChange={(eyeRelated) => {
          change({ eyeRelated });
        }}
      />
      <CheckField
        label="Active"
        checked={form.isActive}
        onChange={(isActive) => {
          change({ isActive });
        }}
      />
      <FormActions error={save.error} isSaving={save.isPending} onCancel={onClose} />
    </form>
  );
}
