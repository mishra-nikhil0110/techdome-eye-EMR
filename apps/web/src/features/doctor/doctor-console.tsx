'use client';

import type { Consultation, Workup } from '@eye-emr/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { SaveCenterProvider, useSaveCenter } from '@/features/autosave/save-center';
import { SaveIndicator } from '@/features/autosave/save-indicator';
import { signVisit, useConsultation } from '@/features/consultation/consultation-api';
import { ConsultationSummary } from '@/features/consultation/consultation-summary';
import { PatientStrip } from '@/features/patient/patient-strip';
import { useWorkup } from '@/features/workup/workup-api';
import { WorkupSummary } from '@/features/workup/workup-summary';
import { formatDate, formatTime } from '@/lib/format';
import { DiagnosisCard } from './diagnosis-card';
import { MedicinesCard } from './medicines-card';
import { NextPatient } from './next-patient';
import { OrdersCard } from './orders-card';
import { PatientVisits } from './patient-visits';
import { ReviewCard } from './review-card';
import { SurgeryCard } from './surgery-card';

const REFRESH_MS = 5_000;

interface DoctorVisitProps {
  readonly workup: Workup;
  readonly consultation: Consultation;
}

export function DoctorConsole({ visitId }: Readonly<{ visitId: string }>) {
  const workup = useWorkup(visitId, REFRESH_MS);
  const consultation = useConsultation(visitId, REFRESH_MS);
  if (!workup.data || !consultation.data) {
    const error = workup.error ?? consultation.error;
    return error ? (
      <ErrorNotice error={error} />
    ) : (
      <p className="text-muted">Loading the visit...</p>
    );
  }
  return (
    <SaveCenterProvider>
      <PatientStrip
        patient={workup.data.patient}
        doctorName={workup.data.visit.doctorName}
        allergies={workup.data.allergies.map((allergy) => allergy.name)}
        noKnownDrugAllergies={workup.data.noKnownDrugAllergies}
      >
        <SignOff workup={workup.data} consultation={consultation.data} />
      </PatientStrip>
      <div className="grid grid-cols-[18rem_minmax(0,1fr)] items-start gap-8">
        <div className="space-y-5">
          <WorkupSummary workup={workup.data} />
          <PatientVisits visit={workup.data.visit} />
        </div>
        {consultation.data.signature ? (
          <SignedConsultation workup={workup.data} consultation={consultation.data} />
        ) : (
          <ConsultationCards visitId={visitId} consultation={consultation.data} />
        )}
      </div>
    </SaveCenterProvider>
  );
}

const blockingNames = (consultation: Consultation): string[] =>
  consultation.medicines.filter((medicine) => medicine.isBlocking).map((medicine) => medicine.name);

function ConsultationCards(props: Readonly<{ visitId: string; consultation: Consultation }>) {
  const blocking = blockingNames(props.consultation);
  return (
    <div className="space-y-5">
      {blocking.length > 0 && (
        <p
          role="alert"
          className="sticky top-20 z-10 rounded-lg bg-allergy px-5 py-3 font-semibold text-white"
        >
          Allergy clash: {blocking.join(', ')}. Replace it or override it with a reason to sign.
        </p>
      )}
      <DiagnosisCard {...props} />
      <MedicinesCard {...props} />
      <OrdersCard {...props} />
      <SurgeryCard {...props} />
      <ReviewCard {...props} />
    </div>
  );
}

function SignedConsultation({ workup, consultation }: DoctorVisitProps) {
  const { signature, surgeryAdvice } = consultation;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          Signed by {signature?.signedBy}
          {signature && ` at ${formatTime(signature.signedAt)}`}
        </h1>
        <p className="mt-1 text-muted">
          Visit on {formatDate(workup.visit.visitDate)}. {workup.patient.firstName} was sent to{' '}
          {surgeryAdvice ? 'the counselor' : 'billing'}. This visit can no longer be changed.
        </p>
      </div>
      <ConsultationSummary consultation={consultation} />
    </div>
  );
}

function SignOff({ workup, consultation }: DoctorVisitProps) {
  const visitId = workup.visit.id;
  const queryClient = useQueryClient();
  const { flushAll } = useSaveCenter();
  const sign = useMutation({
    mutationFn: async () => {
      if (!(await flushAll())) {
        throw new Error('Some changes are not saved yet');
      }
      await signVisit(visitId)();
    },
    onSettled: () => queryClient.invalidateQueries(),
  });
  if (consultation.signature) {
    return (
      <>
        <Link
          href={`/visits/${visitId}/prescription`}
          className="flex min-h-9 items-center rounded-md bg-accent px-4 font-medium text-white hover:bg-accent-strong"
        >
          Print prescription
        </Link>
        <NextPatient visit={workup.visit} />
      </>
    );
  }
  if (workup.visit.stage === 'OPTOM') {
    return <p className="text-muted">Still with the optometrist</p>;
  }
  return (
    <>
      <SaveIndicator />
      {sign.error && (
        <p role="alert" className="text-sm text-allergy">
          {sign.error.message}
        </p>
      )}
      <Button
        disabled={sign.isPending || blockingNames(consultation).length > 0}
        onClick={() => {
          sign.mutate();
        }}
      >
        Sign and complete
      </Button>
    </>
  );
}
