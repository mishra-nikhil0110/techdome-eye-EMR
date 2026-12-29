'use client';

import type { BookingPlan, Consultation, Workup } from '@eye-emr/shared';
import { ErrorNotice } from '@/components/error-notice';
import { EyeTag } from '@/components/eye-tag';
import { useConsultation } from '@/features/consultation/consultation-api';
import { PatientStrip } from '@/features/patient/patient-strip';
import { useWorkup } from '@/features/workup/workup-api';
import { BookingDetails } from './booking-details';
import { BookingEditor } from './booking-editor';
import { useBookingPlan } from './counselling-api';
import { STATUS_LABELS } from './labels';

export function CounselorConsole({ visitId }: Readonly<{ visitId: string }>) {
  const workup = useWorkup(visitId);
  const consultation = useConsultation(visitId);
  const plan = useBookingPlan(visitId);
  if (!workup.data || !consultation.data || !plan.data) {
    return <PendingVisit error={workup.error ?? consultation.error ?? plan.error} />;
  }
  return <CounselorVisit workup={workup.data} consultation={consultation.data} plan={plan.data} />;
}

interface CounselorVisitProps {
  readonly workup: Workup;
  readonly consultation: Consultation;
  readonly plan: BookingPlan;
}

function CounselorVisit({ workup, consultation, plan }: CounselorVisitProps) {
  const visitId = workup.visit.id;
  const { booking } = plan;
  const isClosed = booking?.status === 'CONFIRMED' || booking?.status === 'CANCELLED';
  return (
    <>
      <PatientStrip
        patient={workup.patient}
        doctorName={workup.visit.doctorName}
        allergies={workup.allergies.map((allergy) => allergy.name)}
        noKnownDrugAllergies={workup.noKnownDrugAllergies}
      >
        <p className="font-medium">{booking ? STATUS_LABELS[booking.status] : 'Not booked yet'}</p>
      </PatientStrip>
      <div className="grid grid-cols-[17rem_minmax(0,1fr)] items-start gap-8">
        <FromTheDoctor consultation={consultation} />
        {isClosed ? (
          <BookingDetails visitId={visitId} plan={plan} booking={booking} />
        ) : (
          <BookingEditor key={booking?.version ?? 0} visitId={visitId} plan={plan} />
        )}
      </div>
    </>
  );
}

function FromTheDoctor({ consultation }: Readonly<{ consultation: Consultation }>) {
  const { surgeryAdvice, diagnoses } = consultation;
  if (!surgeryAdvice) {
    return null;
  }
  return (
    <aside className="rounded-lg border border-line bg-surface p-5">
      <h2 className="mb-4 text-lg font-semibold">From the doctor</h2>
      <dl className="space-y-4">
        <div>
          <dt className="text-sm text-muted">Advised surgery</dt>
          <dd className="font-medium">
            {surgeryAdvice.packageName} <EyeTag eye={surgeryAdvice.eye} />
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Priority</dt>
          <dd>{surgeryAdvice.priority === 'URGENT' ? 'Urgent' : 'Routine'}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Diagnosis</dt>
          {diagnoses.length === 0 && <dd className="text-muted">Not recorded</dd>}
          {diagnoses.map((diagnosis) => (
            <dd key={diagnosis.id}>
              {diagnosis.name} <EyeTag eye={diagnosis.eye} />
            </dd>
          ))}
        </div>
        <div>
          <dt className="text-sm text-muted">Note</dt>
          <dd>{surgeryAdvice.counselorNote ?? <span className="text-muted">None</span>}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Advised by</dt>
          <dd>{surgeryAdvice.advisedBy}</dd>
        </div>
      </dl>
    </aside>
  );
}

function PendingVisit({ error }: Readonly<{ error: Error | null }>) {
  return error ? <ErrorNotice error={error} /> : <p className="text-muted">Loading the visit...</p>;
}
