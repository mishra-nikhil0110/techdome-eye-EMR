import { TextField } from '@/components/text-field';
import { isRupeeText } from './rupees';

interface AmountFieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}

export function AmountField({ label, value, onChange }: AmountFieldProps) {
  return (
    <TextField
      label={label}
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={(event) => {
        if (isRupeeText(event.target.value)) {
          onChange(event.target.value);
        }
      }}
    />
  );
}
