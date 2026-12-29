import { DIOPTRE_STEP, formatDioptre, isDioptreStep } from '@eye-emr/shared';

export type LensKind = 'power' | 'axis';

export type LensValue =
  { readonly isValid: true; readonly value: number | null } | { readonly isValid: false };

const NUMBER = /^[+-]?\d{1,3}(\.\d{1,2})?$/;

export function parseLens(text: string, kind: LensKind): LensValue {
  const trimmed = text.trim().replace('−', '-');
  if (trimmed === '') {
    return { isValid: true, value: null };
  }
  if (kind === 'power' && /^pl(ano)?$/i.test(trimmed)) {
    return { isValid: true, value: 0 };
  }
  const value = Number(trimmed);
  const isAllowedStep = kind === 'power' ? isDioptreStep(value) : Number.isInteger(value);
  return NUMBER.test(trimmed) && isAllowedStep ? { isValid: true, value } : { isValid: false };
}

export const formatLens = (value: number | null, kind: LensKind): string => {
  if (value === null) {
    return '';
  }
  return kind === 'power' ? formatDioptre(value) : String(value);
};

export function stepLens(text: string, kind: LensKind, direction: 1 | -1): string {
  const parsed = parseLens(text, kind);
  const current = parsed.isValid ? (parsed.value ?? 0) : 0;
  const step = kind === 'power' ? DIOPTRE_STEP : 1;
  return formatLens(current + step * direction, kind);
}
