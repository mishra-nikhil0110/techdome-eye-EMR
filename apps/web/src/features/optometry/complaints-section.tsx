'use client';

import { COMPLAINT_SITES, DURATION_UNITS, hospitalDate, startDateOf } from '@eye-emr/shared';
import type { AddComplaintInput, ClinicalItem } from '@eye-emr/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Button } from '@/components/button';
import { ChoiceGroup } from '@/components/choice-group';
import { EntryList } from '@/components/entry-list';
import { ErrorNotice } from '@/components/error-notice';
import { EyeTag } from '@/components/eye-tag';
import { TextField } from '@/components/text-field';
import { TypeAhead } from '@/components/type-ahead';
import { createComplaint, searchComplaints } from '@/features/masters/master-api';
import { addComplaint, removeComplaint, useWorkupChange } from '@/features/workup/workup-api';
import type { WorkupProps } from '@/features/workup/workup-api';
import { formatDate } from '@/lib/format';

type Unit = AddComplaintInput['duration']['unit'];

const UNIT_LABELS = { D: 'Days', W: 'Weeks', M: 'Months', Y: 'Years' } as const;

export function ComplaintsSection({ workup }: WorkupProps) {
  const visitId = workup.visit.id;
  const [picked, setPicked] = useState<ClinicalItem>();
  const add = useWorkupChange(visitId, addComplaint(visitId));
  const remove = useWorkupChange(visitId, removeComplaint(visitId));
  const create = useMutation({ mutationFn: createComplaint, onSuccess: setPicked });

  const submit = (input: AddComplaintInput) => {
    add.mutate(input, {
      onSuccess: () => {
        setPicked(undefined);
      },
    });
  };

  return (
    <div className="space-y-5">
      <TypeAhead
        label="Add a complaint"
        searchKey="complaints"
        search={searchComplaints}
        placeholder="Type to search"
        onPick={(item) => {
          add.reset();
          setPicked(item);
        }}
        onAddNew={(name) => {
          create.mutate(name);
        }}
      />
      {picked && (
        <ComplaintDetails
          key={picked.id}
          complaint={picked}
          isSaving={add.isPending}
          onAdd={submit}
        />
      )}
      <ErrorNotice error={create.error ?? add.error ?? remove.error} />
      <EntryList
        emptyText="No complaints recorded."
        onRemove={remove.mutate}
        entries={workup.complaints.map((complaint) => ({
          id: complaint.id,
          name: complaint.name,
          content: (
            <>
              <span className="font-medium">{complaint.name}</span> <EyeTag eye={complaint.site} />
              <span className="block text-sm text-muted">
                {complaint.durationValue} {complaint.durationUnit}, since{' '}
                {formatDate(complaint.startDate)}
              </span>
            </>
          ),
        }))}
      />
    </div>
  );
}

interface ComplaintDetailsProps {
  readonly complaint: ClinicalItem;
  readonly isSaving: boolean;
  readonly onAdd: (input: AddComplaintInput) => void;
}

function ComplaintDetails({ complaint, isSaving, onAdd }: ComplaintDetailsProps) {
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState<Unit>('D');
  const [site, setSite] = useState<AddComplaintInput['site']>();
  const value = Number(amount);
  const isReady = value > 0 && (site !== undefined || !complaint.eyeRelated);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (isReady) {
      onAdd({ complaintId: complaint.id, duration: { value, unit }, ...(site && { site }) });
    }
  };

  return (
    <form onSubmit={submit} className="rounded-md bg-accent-soft p-4">
      <p className="mb-3 text-lg font-semibold">{complaint.name}</p>
      <div className="flex flex-wrap items-end gap-5">
        <div className="w-20">
          <TextField
            label="For"
            inputMode="numeric"
            maxLength={3}
            autoFocus
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value.replaceAll(/\D/g, ''));
            }}
          />
        </div>
        <ChoiceGroup
          label="Unit"
          options={DURATION_UNITS}
          labels={UNIT_LABELS}
          value={unit}
          onChange={setUnit}
        />
        {complaint.eyeRelated && (
          <ChoiceGroup label="Eye" options={COMPLAINT_SITES} value={site} onChange={setSite} />
        )}
        <Button type="submit" disabled={!isReady || isSaving}>
          Add complaint
        </Button>
      </div>
      {value > 0 && (
        <p className="mt-3 text-sm text-muted">
          Started {formatDate(startDateOf(hospitalDate(new Date()), { value, unit }))}
        </p>
      )}
    </form>
  );
}
