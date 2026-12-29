'use client';

import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';

export type DecisionKind = 'pending' | 'postpone' | 'cancel';

export interface Decision {
  readonly kind: DecisionKind;
  readonly reason: string;
  readonly followUpDate: string;
}

const TITLES: Readonly<Record<DecisionKind, string>> = {
  pending: 'Keep pending',
  postpone: 'Postpone',
  cancel: 'Cancel surgery',
};

interface DecisionBarProps {
  readonly kinds: readonly DecisionKind[];
  readonly today: string;
  readonly isSaving: boolean;
  readonly onDecide: (decision: Decision) => void;
}

export function DecisionBar({ kinds, today, isSaving, onDecide }: DecisionBarProps) {
  const [open, setOpen] = useState<DecisionKind>();
  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        {kinds.map((kind) => (
          <Button
            key={kind}
            variant="secondary"
            aria-expanded={kind === open}
            onClick={() => {
              setOpen(kind === open ? undefined : kind);
            }}
          >
            {TITLES[kind]}
          </Button>
        ))}
      </div>
      {open && (
        <DecisionForm
          key={open}
          kind={open}
          today={today}
          isSaving={isSaving}
          onDecide={onDecide}
        />
      )}
    </div>
  );
}

interface DecisionFormProps extends Omit<DecisionBarProps, 'kinds'> {
  readonly kind: DecisionKind;
}

function DecisionForm({ kind, today, isSaving, onDecide }: DecisionFormProps) {
  const [reason, setReason] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    onDecide({ kind, reason, followUpDate });
  };
  return (
    <form onSubmit={submit} className="flex items-end gap-4 rounded-md bg-accent-soft p-4">
      {kind !== 'cancel' && (
        <div className="w-48">
          <TextField
            label={kind === 'pending' ? 'Follow-up date' : 'Follow-up date (optional)'}
            type="date"
            min={today}
            required={kind === 'pending'}
            value={followUpDate}
            onChange={(event) => {
              setFollowUpDate(event.target.value);
            }}
          />
        </div>
      )}
      {kind !== 'pending' && (
        <div className="flex-1">
          <TextField
            label="Reason"
            required
            minLength={3}
            maxLength={200}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
            }}
          />
        </div>
      )}
      <Button type="submit" disabled={isSaving}>
        {kind === 'cancel' ? 'Cancel this surgery' : 'Save'}
      </Button>
    </form>
  );
}
