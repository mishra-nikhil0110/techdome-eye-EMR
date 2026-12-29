import type { Patient } from '@eye-emr/shared';
import { Button } from '@/components/button';
import { PatientRow } from '@/features/patient/patient-row';

interface DuplicateWarningProps {
  readonly matches: readonly Patient[];
  readonly onChoose: (patient: Patient) => void;
  readonly onRegisterAnyway: () => void;
}

export function DuplicateWarning({ matches, onChoose, onRegisterAnyway }: DuplicateWarningProps) {
  return (
    <section role="alert" className="rounded-md border border-accent bg-surface p-4">
      <h3 className="font-semibold">This patient may already be registered</h3>
      <p className="mt-1 text-sm text-muted">
        The mobile number and first name match. Choose the record if it is the same person.
      </p>
      <ul className="my-3 divide-y divide-line border-y border-line">
        {matches.map((patient) => (
          <li key={patient.id}>
            <PatientRow patient={patient} onChoose={onChoose} />
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={onRegisterAnyway}>
        Register as a new patient
      </Button>
    </section>
  );
}
