'use client';

import { useState } from 'react';

const BPS_PER_PERCENT = 100;
const MAX_PERCENT = 100;
const PERCENT = /^\d{0,3}(\.\d{0,2})?$/;

interface PercentFieldProps {
  readonly label: string;
  readonly bps: number;
  readonly onChange: (bps: number) => void;
}

export function PercentField({ label, bps, onChange }: PercentFieldProps) {
  const [text, setText] = useState(bps === 0 ? '' : String(bps / BPS_PER_PERCENT));
  return (
    <span className="inline-flex items-center gap-1">
      <input
        aria-label={label}
        inputMode="decimal"
        placeholder="0"
        value={text}
        className="min-h-9 w-16 rounded-md border border-control bg-surface px-2 text-right"
        onChange={(event) => {
          const next = event.target.value;
          const percent = Number(next);
          if (PERCENT.test(next) && percent <= MAX_PERCENT) {
            setText(next);
            onChange(Math.round(percent * BPS_PER_PERCENT));
          }
        }}
      />
      %
    </span>
  );
}

export const formatPercent = (bps: number): string => `${String(bps / BPS_PER_PERCENT)}%`;
