'use client';

import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Button } from '@/components/button';
import { EyeTag } from '@/components/eye-tag';
import { TextField } from '@/components/text-field';
import type { OverrideInput, Prescribed } from '@/features/consultation/consultation-api';
import { describeDose } from '@/features/consultation/consultation-summary';

export interface MedicineActions {
  readonly onRemove: (id: string) => void;
  readonly onReplace: (medicine: Prescribed) => void;
  readonly onOverride: (input: OverrideInput) => void;
}

interface MedicineRowProps extends MedicineActions {
  readonly medicine: Prescribed;
}

export function MedicineRow({ medicine, onRemove, onReplace, onOverride }: MedicineRowProps) {
  const { name, eye, clashingSalts, isBlocking, overrideReason } = medicine;
  const salts = clashingSalts.join(', ');
  return (
    <li className={`px-4 py-3 ${isBlocking ? 'bg-allergy-soft' : ''}`}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <span className="font-medium">{name}</span> <EyeTag eye={eye} />
          <span className="block text-sm text-muted">{describeDose(medicine)}</span>
        </div>
        <button
          type="button"
          aria-label={`Remove ${name}`}
          className="min-h-9 text-sm text-muted underline underline-offset-4 hover:text-allergy"
          onClick={() => {
            onRemove(medicine.id);
          }}
        >
          Remove
        </button>
      </div>
      {isBlocking && (
        <>
          <p className="mt-2 font-semibold text-allergy">Patient is allergic to {salts}</p>
          <ClashActions
            onReplace={() => {
              onReplace(medicine);
            }}
            onOverride={(reason) => {
              onOverride({ id: medicine.id, reason });
            }}
          />
        </>
      )}
      {!isBlocking && clashingSalts.length > 0 && (
        <p className="mt-1 text-sm text-allergy">
          Allergic to {salts}. Overridden: {overrideReason}
        </p>
      )}
    </li>
  );
}

interface ClashActionsProps {
  readonly onReplace: () => void;
  readonly onOverride: (reason: string) => void;
}

function ClashActions({ onReplace, onOverride }: ClashActionsProps) {
  const [reason, setReason] = useState<string>();
  if (reason === undefined) {
    return (
      <div className="mt-3 flex gap-3">
        <Button onClick={onReplace}>Replace</Button>
        <Button
          variant="secondary"
          onClick={() => {
            setReason('');
          }}
        >
          Override
        </Button>
      </div>
    );
  }
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    onOverride(reason);
  };
  return (
    <form onSubmit={submit} className="mt-3 flex items-end gap-3">
      <div className="flex-1">
        <TextField
          label="Reason for the override"
          autoFocus
          required
          minLength={3}
          maxLength={200}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
          }}
        />
      </div>
      <Button type="submit">Save override</Button>
      <Button
        variant="secondary"
        onClick={() => {
          setReason(undefined);
        }}
      >
        Cancel
      </Button>
    </form>
  );
}
