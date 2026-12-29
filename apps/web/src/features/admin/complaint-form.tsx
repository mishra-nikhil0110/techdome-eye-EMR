'use client';

import type { AdminComplaint } from '@eye-emr/shared';
import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { TextField } from '@/components/text-field';
import { fieldErrorsOf } from '@/lib/form-data';
import { useComplaints, useSaveMaster } from './admin-api';
import { CheckField } from './check-field';
import { FormActions } from './form-actions';
import { MasterEditor } from './master-editor';

export function ComplaintMaster() {
  return (
    <MasterEditor
      noun="complaint"
      list={useComplaints()}
      describe={(item) => (item.eyeRelated ? 'Needs an eye' : 'No eye')}
      renderForm={(item, close) => <ComplaintForm complaint={item} onClose={close} />}
    />
  );
}

interface ComplaintFormProps {
  readonly complaint: AdminComplaint | undefined;
  readonly onClose: () => void;
}

function ComplaintForm({ complaint, onClose }: ComplaintFormProps) {
  const [form, setForm] = useState({
    name: complaint?.name ?? '',
    eyeRelated: complaint?.eyeRelated ?? true,
    isActive: complaint?.isActive ?? true,
  });
  const save = useSaveMaster('complaints', complaint?.id);
  const change = (next: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...next }));
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    save.mutate(form, { onSuccess: onClose });
  };
  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <TextField
        label="Name"
        autoFocus
        value={form.name}
        {...errorProp(fieldErrorsOf(save.error).name)}
        onChange={(event) => {
          change({ name: event.target.value });
        }}
      />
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

const errorProp = (error: string | undefined) => (error ? { error } : {});
