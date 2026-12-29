import type { Patient } from '@eye-emr/shared';
import { describePatient, fullName } from '@/lib/format';

interface PatientRowProps {
  readonly patient: Patient;
  readonly onChoose: (patient: Patient) => void;
}

export function PatientRow({ patient, onChoose }: PatientRowProps) {
  return (
    <button
      type="button"
      onClick={() => {
        onChoose(patient);
      }}
      className="grid min-h-12 w-full grid-cols-[1fr_auto] items-center gap-4 px-4 py-2 text-left hover:bg-accent-soft"
    >
      <span>
        <span className="block font-medium">{fullName(patient)}</span>
        <span className="text-sm text-muted">{describePatient(patient)}</span>
      </span>
      <span className="text-right text-sm text-muted">
        <span className="block">UHID {patient.uhid}</span>
        <span>{patient.mobile}</span>
      </span>
    </button>
  );
}
