'use client';

import type { Consultation, Workup } from '@eye-emr/shared';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { useConsultation } from '@/features/consultation/consultation-api';
import { ConsultationSummary } from '@/features/consultation/consultation-summary';
import { GlassRxTable } from '@/features/workup/glass-rx-table';
import { useWorkup } from '@/features/workup/workup-api';
import { describePatient, formatDate, formatTime, fullName } from '@/lib/format';

export function PrescriptionSheet({ visitId }: Readonly<{ visitId: string }>) {
  const workup = useWorkup(visitId);
  const consultation = useConsultation(visitId);
  if (!workup.data || !consultation.data) {
    const error = workup.error ?? consultation.error;
    return error ? <ErrorNotice error={error} /> : <p>Loading the prescription...</p>;
  }
  if (!consultation.data.signature) {
    return <p>The prescription can be printed after the doctor signs the visit.</p>;
  }
  return (
    <div className="max-w-3xl">
      <Button
        className="mb-5 print:hidden"
        onClick={() => {
          window.print();
        }}
      >
        Print
      </Button>
      <Sheet
        workup={workup.data}
        consultation={consultation.data}
        signature={consultation.data.signature}
      />
    </div>
  );
}

interface SheetProps {
  readonly workup: Workup;
  readonly consultation: Consultation;
  readonly signature: NonNullable<Consultation['signature']>;
}

function Sheet({ workup, consultation, signature }: SheetProps) {
  const { patient, visit, glassRx } = workup;
  return (
    <article className="space-y-6 rounded-lg border border-line bg-surface p-10 print:border-0 print:p-0">
      <header className="flex justify-between border-b border-ink pb-4">
        <div>
          <h1 className="text-2xl font-semibold">Prescription</h1>
          <p>{visit.doctorName}</p>
        </div>
        <p>{formatDate(visit.visitDate)}</p>
      </header>
      <div>
        <p className="text-lg font-semibold">{fullName(patient)}</p>
        <p>
          {describePatient(patient)}. UHID {patient.uhid}
        </p>
        <p className="mt-1 font-semibold">{describeAllergies(workup)}</p>
      </div>
      <ConsultationSummary consultation={consultation} />
      {glassRx && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Glasses</h2>
          <GlassRxTable glassRx={glassRx} />
        </section>
      )}
      <footer className="pt-10 text-right">
        <p className="font-semibold">{signature.signedBy}</p>
        <p className="text-muted">Signed electronically at {formatTime(signature.signedAt)}</p>
      </footer>
    </article>
  );
}

function describeAllergies({ allergies, noKnownDrugAllergies }: Workup): string {
  if (allergies.length > 0) {
    return `Drug allergy: ${allergies.map((allergy) => allergy.name).join(', ')}`;
  }
  return noKnownDrugAllergies ? 'No known drug allergies' : 'Drug allergies not recorded';
}
