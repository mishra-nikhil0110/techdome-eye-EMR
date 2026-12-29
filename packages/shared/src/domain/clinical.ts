export interface DistanceRx {
  readonly sph: number | null;
  readonly cyl: number | null;
  readonly axis: number | null;
  readonly add: number | null;
}

export interface NearRx {
  readonly sph: number | null;
  readonly cyl: number | null;
  readonly axis: number | null;
}

interface Range {
  readonly min: number;
  readonly max: number;
}

export const CLINICAL_LIMITS = {
  sph: { min: -30, max: 30 },
  cyl: { min: -10, max: 10 },
  axis: { min: 0, max: 180 },
  iop: { min: 0, max: 80 },
  cct: { min: 300, max: 800 },
} as const satisfies Record<string, Range>;

export type ClinicalMeasure = keyof typeof CLINICAL_LIMITS;

export const DIOPTRE_STEP = 0.25;

const REFERENCE_CCT = 545;
const PRESSURE_PER_MICRON = 0.05;

export function nearRxFrom({ sph, cyl, axis, add }: DistanceRx): NearRx {
  if (sph === null || add === null) {
    return { sph: null, cyl: null, axis: null };
  }
  return { sph: roundTo(sph + add, 2), cyl, axis };
}

export function correctedIop(iop: number | null, cct: number | null): number | null {
  if (iop === null || cct === null) {
    return null;
  }
  return roundTo(iop + (REFERENCE_CCT - cct) * PRESSURE_PER_MICRON, 1);
}

export function isOutOfRange(measure: ClinicalMeasure, value: number | null): boolean {
  const { min, max } = CLINICAL_LIMITS[measure];
  return value !== null && (value < min || value > max);
}

export const isDioptreStep = (value: number): boolean => Number.isInteger(value / DIOPTRE_STEP);

export function formatDioptre(value: number): string {
  if (value === 0) {
    return 'Plano';
  }
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}`;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(Number((value * factor).toFixed(6))) / factor;
}
