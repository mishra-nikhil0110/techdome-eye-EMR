import { useId } from 'react';

interface ChoiceGroupProps<T extends string> {
  readonly label: string;
  readonly options: readonly T[];
  readonly value: T | undefined;
  readonly onChange: (value: T) => void;
  readonly labels?: Readonly<Partial<Record<T, string>>>;
}

const EYE_COLOURS: Readonly<Record<string, string>> = {
  RE: 'has-checked:bg-right-eye',
  LE: 'has-checked:bg-left-eye',
};

export function ChoiceGroup<T extends string>(props: ChoiceGroupProps<T>) {
  const { label, options, value, onChange, labels } = props;
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1 font-medium">{label}</legend>
      <div className="flex w-fit overflow-hidden rounded-md border border-control bg-surface">
        {options.map((option) => (
          <label
            key={option}
            className={`flex min-h-9.5 cursor-pointer items-center border-l border-line px-3 first:border-l-0 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ink ${EYE_COLOURS[option] ?? 'has-checked:bg-accent'}`}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={option === value}
              onChange={() => {
                onChange(option);
              }}
            />
            {labels?.[option] ?? option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
