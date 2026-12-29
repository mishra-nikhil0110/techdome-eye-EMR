import { useId } from 'react';
import type { InputHTMLAttributes, SelectHTMLAttributes } from 'react';

const CONTROL =
  'min-h-10 w-full rounded-md border border-control bg-surface px-3 aria-invalid:border-allergy';

interface FieldProps {
  readonly label: string;
  readonly error?: string;
}

type TextFieldProps = FieldProps & InputHTMLAttributes<HTMLInputElement>;
type SelectFieldProps = FieldProps & SelectHTMLAttributes<HTMLSelectElement>;

const describe = (id: string, error: string | undefined) => ({
  id,
  'aria-invalid': Boolean(error),
  'aria-describedby': error ? `${id}-error` : undefined,
  className: CONTROL,
});

export function TextField({ label, error, ...rest }: TextFieldProps) {
  const id = useId();
  return (
    <div>
      <FieldLabel id={id} label={label} />
      <input {...describe(id, error)} {...rest} />
      <FieldError id={id} error={error} />
    </div>
  );
}

export function SelectField({ label, error, children, ...rest }: SelectFieldProps) {
  const id = useId();
  return (
    <div>
      <FieldLabel id={id} label={label} />
      <select {...describe(id, error)} {...rest}>
        {children}
      </select>
      <FieldError id={id} error={error} />
    </div>
  );
}

function FieldLabel({ id, label }: Readonly<{ id: string; label: string }>) {
  return (
    <label htmlFor={id} className="mb-1 block font-medium">
      {label}
    </label>
  );
}

function FieldError({ id, error }: Readonly<{ id: string; error: string | undefined }>) {
  if (!error) {
    return null;
  }
  return (
    <p id={`${id}-error`} className="mt-1 text-sm text-allergy">
      {error}
    </p>
  );
}
