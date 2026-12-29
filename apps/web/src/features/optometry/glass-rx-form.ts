import type { EyeRx, GlassRx } from '@eye-emr/shared';
import { formatLens, parseLens } from './lens-value';
import type { LensKind } from './lens-value';

export type EyeText = Readonly<Record<keyof EyeRx, string>>;

export interface GlassText {
  readonly re: EyeText;
  readonly le: EyeText;
}

export const LENS_KINDS: Readonly<Record<keyof EyeRx, LensKind>> = {
  sph: 'power',
  cyl: 'power',
  axis: 'axis',
  add: 'power',
  nearSph: 'power',
  nearCyl: 'power',
  nearAxis: 'axis',
};

const FIELDS = Object.keys(LENS_KINDS) as (keyof EyeRx)[];

const mapFields = <T>(read: (field: keyof EyeRx) => T): Record<keyof EyeRx, T> =>
  Object.fromEntries(FIELDS.map((field) => [field, read(field)])) as Record<keyof EyeRx, T>;

const toEyeText = (eye: EyeRx | undefined): EyeText =>
  mapFields((field) => formatLens(eye?.[field] ?? null, LENS_KINDS[field]));

export const toGlassText = (rx: GlassRx | null): GlassText => ({
  re: toEyeText(rx?.re),
  le: toEyeText(rx?.le),
});

export const readEye = (eye: EyeText): EyeRx =>
  mapFields((field) => {
    const parsed = parseLens(eye[field], LENS_KINDS[field]);
    return parsed.isValid ? parsed.value : null;
  });

const isEyeValid = (eye: EyeText): boolean =>
  FIELDS.every((field) => parseLens(eye[field], LENS_KINDS[field]).isValid);

export const isGlassValid = ({ re, le }: GlassText): boolean => isEyeValid(re) && isEyeValid(le);
