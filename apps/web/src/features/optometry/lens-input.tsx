'use client';

import { isOutOfRange } from '@eye-emr/shared';
import type { ClinicalMeasure } from '@eye-emr/shared';
import type { KeyboardEvent } from 'react';
import { formatLens, parseLens, stepLens } from './lens-value';
import type { LensKind } from './lens-value';

interface LensInputProps {
  readonly label: string;
  readonly kind: LensKind;
  readonly measure: ClinicalMeasure;
  readonly text: string;
  readonly onChange: (text: string) => void;
  readonly autoValue?: number | null;
}

export function LensInput(props: LensInputProps) {
  const { label, kind, onChange } = props;
  const { isAuto, isFlagged, shown, parsed } = describeLensInput(props);

  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      onChange(stepLens(shown, kind, event.key === 'ArrowUp' ? 1 : -1));
    }
  };

  return (
    <div>
      <input
        aria-label={label}
        aria-invalid={!parsed.isValid}
        value={shown}
        className={`min-h-10 w-full rounded-md border px-2 aria-invalid:border-allergy ${isAuto ? 'bg-auto' : 'bg-surface'} ${isFlagged ? 'border-left-eye' : 'border-control'}`}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        onFocus={(event) => {
          event.target.select();
        }}
        onBlur={() => {
          if (!isAuto && parsed.isValid) {
            onChange(formatLens(parsed.value, kind));
          }
        }}
        onKeyDown={handleKey}
      />
      {isFlagged && <p className="mt-0.5 text-sm font-medium">Check: unusual value</p>}
      {!parsed.isValid && (
        <p className="mt-0.5 text-sm text-allergy">
          {kind === 'power' ? 'Use steps of 0.25' : 'Use whole degrees'}
        </p>
      )}
    </div>
  );
}

function describeLensInput({ kind, measure, text, autoValue }: LensInputProps) {
  const parsed = parseLens(text, kind);
  const isAuto = autoValue !== undefined && text === '';
  const typedValue = parsed.isValid ? parsed.value : null;
  const value = isAuto ? autoValue : typedValue;
  return {
    parsed,
    isAuto,
    shown: isAuto ? formatLens(autoValue, kind) : text,
    isFlagged: isOutOfRange(measure, value),
  };
}
