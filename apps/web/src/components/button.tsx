import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary';

const VARIANTS: Readonly<Record<Variant, string>> = {
  primary: 'bg-accent text-white hover:bg-accent-strong',
  secondary: 'border border-control bg-surface text-ink hover:bg-accent-soft',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant;
}

export function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  ...rest
}: Readonly<ButtonProps>) {
  return (
    <button
      type={type}
      className={`min-h-9 rounded-md px-4 font-medium disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}
