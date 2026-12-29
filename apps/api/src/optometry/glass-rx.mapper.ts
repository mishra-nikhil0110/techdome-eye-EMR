import type { EyeRx, GlassRx } from '@eye-emr/shared';
import type { glassPrescriptions } from '../database/schema';

type GlassRow = typeof glassPrescriptions.$inferSelect;
type GlassValues = Omit<
  GlassRow,
  'id' | 'visitId' | 'version' | 'createdAt' | 'createdBy' | 'updatedAt' | 'updatedBy'
>;

export const toGlassValues = ({ re, le }: GlassRx): GlassValues => ({
  reSph: re.sph,
  reCyl: re.cyl,
  reAxis: re.axis,
  reAdd: re.add,
  reNearSphOverride: re.nearSph,
  reNearCylOverride: re.nearCyl,
  reNearAxisOverride: re.nearAxis,
  leSph: le.sph,
  leCyl: le.cyl,
  leAxis: le.axis,
  leAdd: le.add,
  leNearSphOverride: le.nearSph,
  leNearCylOverride: le.nearCyl,
  leNearAxisOverride: le.nearAxis,
});

export const toGlassRx = (row: GlassRow): GlassRx => ({
  re: toRightEye(row),
  le: toLeftEye(row),
  version: row.version,
});

const toRightEye = (row: GlassRow): EyeRx => ({
  sph: row.reSph,
  cyl: row.reCyl,
  axis: row.reAxis,
  add: row.reAdd,
  nearSph: row.reNearSphOverride,
  nearCyl: row.reNearCylOverride,
  nearAxis: row.reNearAxisOverride,
});

const toLeftEye = (row: GlassRow): EyeRx => ({
  sph: row.leSph,
  cyl: row.leCyl,
  axis: row.leAxis,
  add: row.leAdd,
  nearSph: row.leNearSphOverride,
  nearCyl: row.leNearCylOverride,
  nearAxis: row.leNearAxisOverride,
});
