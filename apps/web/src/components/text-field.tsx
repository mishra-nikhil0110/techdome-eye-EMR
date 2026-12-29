import { useId } from 'react';
import type { InputHTMLAttributes } from 'react';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly label: string;
  readonly error?: string | undefined;
}

export function TextField({ label, error, ...rest }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="min-h-10 w-full rounded-md border border-control bg-surface px-3 aria-invalid:border-allergy"
        {...rest}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-allergy">
          {error}
        </p>
      )}
    </div>
  );
}
