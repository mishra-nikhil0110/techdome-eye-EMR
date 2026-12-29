import type { Patient } from '@eye-emr/shared';
import type { ReactNode } from 'react';
import { describePatient, fullName } from '@/lib/format';

interface PatientStripProps {
  readonly patient: Patient;
  readonly doctorName: string;
  readonly allergies: readonly string[];
  readonly noKnownDrugAllergies: boolean;
  readonly children?: ReactNode;
}

export function PatientStrip(props: PatientStripProps) {
  const { patient, doctorName, allergies, noKnownDrugAllergies, children } = props;
  return (
    <header className="sticky top-0 z-10 -mx-8 -mt-7 mb-7 flex min-h-16 items-center gap-6 border-b border-line bg-surface px-8 py-3">
      <div>
        <p className="text-lg leading-tight font-semibold">{fullName(patient)}</p>
        <p className="text-sm text-muted">
          {describePatient(patient)}. UHID {patient.uhid}. {doctorName}
        </p>
      </div>
      <AllergyStatus allergies={allergies} noKnownDrugAllergies={noKnownDrugAllergies} />
      {children && <div className="ml-auto flex items-center gap-4">{children}</div>}
    </header>
  );
}

type AllergyStatusProps = Pick<PatientStripProps, 'allergies' | 'noKnownDrugAllergies'>;

function AllergyStatus({ allergies, noKnownDrugAllergies }: AllergyStatusProps) {
  if (allergies.length > 0) {
    return (
      <p className="rounded-md bg-allergy-soft px-3 py-1 font-semibold text-allergy">
        Allergy: {allergies.join(', ')}
      </p>
    );
  }
  return (
    <p className="text-sm text-muted">
      {noKnownDrugAllergies ? 'No known drug allergies' : 'Allergies not recorded'}
    </p>
  );
}
