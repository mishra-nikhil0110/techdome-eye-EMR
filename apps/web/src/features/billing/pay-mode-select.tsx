import { PAY_MODES } from '@eye-emr/shared';
import type { PayMode } from '@eye-emr/shared';
import { SelectField } from '@/components/text-field';
import { PAY_MODE_LABELS } from './labels';

interface PayModeSelectProps {
  readonly value: PayMode;
  readonly isCardTaken?: boolean;
  readonly onChange: (value: PayMode) => void;
}

export function PayModeSelect({ value, isCardTaken = false, onChange }: PayModeSelectProps) {
  return (
    <SelectField
      label="Paid by"
      value={value}
      onChange={(event) => {
        onChange(PAY_MODES.find((mode) => mode === event.target.value) ?? value);
      }}
    >
      {PAY_MODES.map((mode) => (
        <option key={mode} value={mode} disabled={mode === 'CARD' && isCardTaken}>
          {PAY_MODE_LABELS[mode]}
        </option>
      ))}
    </SelectField>
  );
}
