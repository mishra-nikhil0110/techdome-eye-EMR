import type { Consultation } from '@eye-emr/shared';
import type { AllergyClash, MedicineRecord } from './consultation.repository';

type PrescribedMedicine = Consultation['medicines'][number];

export function withClashes(
  { decidedAt, ...medicine }: MedicineRecord,
  clashes: readonly AllergyClash[],
): PrescribedMedicine {
  const own = clashes.filter((clash) => clash.visitMedicineId === medicine.id);
  const isCovered = (clash: AllergyClash) =>
    medicine.overrideReason !== null && clash.recordedAt <= decidedAt;
  return {
    ...medicine,
    clashingSalts: own.map((clash) => clash.salt),
    isBlocking: !own.every(isCovered),
  };
}
