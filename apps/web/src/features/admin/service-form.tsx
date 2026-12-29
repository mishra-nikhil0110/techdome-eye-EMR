'use client';

import { BED_CATEGORIES, SERVICE_CATEGORIES, SERVICE_TYPES } from '@eye-emr/shared';
import type { AdminService } from '@eye-emr/shared';
import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { ChoiceGroup } from '@/components/choice-group';
import { PercentField } from '@/components/percent-field';
import { TextField } from '@/components/text-field';
import { BED_LABELS } from '@/features/counselling/labels';
import { fieldErrorsOf } from '@/lib/form-data';
import { useSaveMaster, useServices } from './admin-api';
import { CheckField } from './check-field';
import { FormActions } from './form-actions';
import { MasterEditor } from './master-editor';
import { RateInput } from './rate-input';
import { hasAllRates, toServiceForm, toServiceInput } from './service-form-state';
import type { ServiceForm } from './service-form-state';

const CATEGORY_LABELS = {
  CONSULTATION: 'Consultation',
  INVESTIGATION: 'Investigation',
  PROCEDURE: 'Procedure',
  PACKAGE: 'Package',
} as const;
const TYPE_LABELS = { OPD: 'OPD', IPD: 'IPD', ALL: 'All' } as const;
const FLAGS = [
  { key: 'eyeRelated', label: 'Needs an eye' },
  { key: 'rateEditable', label: 'Rate editable' },
  { key: 'isActive', label: 'Active' },
] as const;

type ChangeService = (change: Partial<ServiceForm>) => void;

export function ServiceMaster() {
  return (
    <MasterEditor
      noun="service"
      list={useServices()}
      describe={(item) => `${item.code}, ${item.department}, ${CATEGORY_LABELS[item.category]}`}
      renderForm={(item, close) => <ServiceEditor service={item} onClose={close} />}
    />
  );
}

interface ServiceEditorProps {
  readonly service: AdminService | undefined;
  readonly onClose: () => void;
}

function ServiceEditor({ service, onClose }: ServiceEditorProps) {
  const [form, setForm] = useState(() => toServiceForm(service));
  const [isRateMissing, setIsRateMissing] = useState(false);
  const save = useSaveMaster('services', service?.id);
  const change: ChangeService = (next) => {
    setForm((current) => ({ ...current, ...next }));
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    setIsRateMissing(!hasAllRates(form));
    if (hasAllRates(form)) {
      save.mutate(toServiceInput(form), { onSuccess: onClose });
    }
  };
  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <ServiceDetails
        form={form}
        errors={fieldErrorsOf(save.error)}
        isDepartmentLocked={service !== undefined}
        onChange={change}
      />
      <ServiceRates form={form} onChange={change} />
      {isRateMissing && (
        <p role="alert" className="font-medium text-allergy">
          Enter a rate for every bed category
        </p>
      )}
      <div className="flex flex-wrap gap-x-6">
        {FLAGS.map(({ key, label }) => (
          <CheckField
            key={key}
            label={label}
            checked={form[key]}
            onChange={(checked) => {
              change({ [key]: checked });
            }}
          />
        ))}
      </div>
      <FormActions error={save.error} isSaving={save.isPending} onCancel={onClose} />
    </form>
  );
}

interface ServiceDetailsProps {
  readonly form: ServiceForm;
  readonly errors: Readonly<Record<string, string>>;
  readonly isDepartmentLocked: boolean;
  readonly onChange: ChangeService;
}

function ServiceDetails({ form, errors, isDepartmentLocked, onChange }: ServiceDetailsProps) {
  const fields = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Name' },
    { key: 'department', label: isDepartmentLocked ? 'Department (locked)' : 'Department' },
  ] as const;
  return (
    <>
      {fields.map(({ key, label }) => (
        <TextField
          key={key}
          label={label}
          value={form[key]}
          disabled={key === 'department' && isDepartmentLocked}
          {...(errors[key] && { error: errors[key] })}
          onChange={(event) => {
            onChange({ [key]: event.target.value });
          }}
        />
      ))}
      <ChoiceGroup
        label="Category"
        options={SERVICE_CATEGORIES}
        labels={CATEGORY_LABELS}
        value={form.category}
        onChange={(category) => {
          onChange({ category });
        }}
      />
      <ChoiceGroup
        label="Type"
        options={SERVICE_TYPES}
        labels={TYPE_LABELS}
        value={form.type}
        onChange={(type) => {
          onChange({ type });
        }}
      />
    </>
  );
}

function ServiceRates({ form, onChange }: Pick<ServiceDetailsProps, 'form' | 'onChange'>) {
  return (
    <fieldset>
      <legend className="mb-2 font-medium">Rates in rupees</legend>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2">
        {BED_CATEGORIES.map((bed) => (
          <div key={bed} className="flex items-center justify-between">
            <span>{BED_LABELS[bed]}</span>
            <RateInput
              label={`${BED_LABELS[bed]} rate`}
              value={form.rates[bed]}
              onChange={(rate) => {
                onChange({ rates: { ...form.rates, [bed]: rate } });
              }}
            />
          </div>
        ))}
        <div className="flex items-center justify-between">
          <span>Max discount</span>
          <PercentField
            label="Max discount"
            bps={form.maxDiscountBps}
            onChange={(maxDiscountBps) => {
              onChange({ maxDiscountBps });
            }}
          />
        </div>
      </div>
    </fieldset>
  );
}
