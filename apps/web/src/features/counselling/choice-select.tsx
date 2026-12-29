import { SelectField } from '@/components/text-field';

interface ChoiceSelectProps<T extends string> {
  readonly label: string;
  readonly labels: Readonly<Record<T, string>>;
  readonly value: T | null;
  readonly onChange: (value: T | null) => void;
}

export function ChoiceSelect<T extends string>(props: ChoiceSelectProps<T>) {
  const { label, labels, value, onChange } = props;
  const options = Object.keys(labels) as T[];
  return (
    <SelectField
      label={label}
      value={value ?? ''}
      onChange={(event) => {
        onChange(options.find((option) => option === event.target.value) ?? null);
      }}
    >
      <option value="">Choose</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {labels[option]}
        </option>
      ))}
    </SelectField>
  );
}
