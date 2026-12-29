import { isRupeeText } from '@/features/billing/rupees';

interface RateInputProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}

export function RateInput({ label, value, onChange }: RateInputProps) {
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      value={value}
      className="min-h-9 w-24 rounded-md border border-control bg-surface px-2 text-right"
      onChange={(event) => {
        if (isRupeeText(event.target.value)) {
          onChange(event.target.value);
        }
      }}
    />
  );
}
