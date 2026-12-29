'use client';

import { EYES } from '@eye-emr/shared';
import type { ClinicalItem, Eye } from '@eye-emr/shared';
import { useState } from 'react';
import type { ReactNode, SubmitEvent } from 'react';
import { Button } from '@/components/button';
import { ChoiceGroup } from '@/components/choice-group';

interface PickedItemFormProps {
  readonly item: ClinicalItem;
  readonly action: string;
  readonly isSaving: boolean;
  readonly initialEye?: Eye;
  readonly onSubmit: (eye: Eye | undefined) => void;
  readonly onCancel: () => void;
  readonly children?: ReactNode;
}

export function PickedItemForm(props: PickedItemFormProps) {
  const { item, action, isSaving, initialEye, onSubmit, onCancel, children } = props;
  const [eye, setEye] = useState(item.eyeRelated ? initialEye : undefined);
  const [isEyeMissing, setIsEyeMissing] = useState(false);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const isMissing = item.eyeRelated && !eye;
    setIsEyeMissing(isMissing);
    if (!isMissing) {
      onSubmit(eye);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-md bg-accent-soft p-4">
      <p className="mb-3 font-semibold">{item.name}</p>
      <div className="flex flex-wrap items-end gap-4">
        {item.eyeRelated && (
          <ChoiceGroup label="Eye" options={EYES} value={eye} onChange={setEye} />
        )}
        {children}
        <Button type="submit" disabled={isSaving}>
          {action}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {isEyeMissing && !eye && (
        <p role="alert" className="mt-3 font-medium text-allergy">
          Choose the eye
        </p>
      )}
    </form>
  );
}
