'use client';

import type { Patient } from '@eye-emr/shared';
import Link from 'next/link';
import { useState } from 'react';
import { ErrorNotice } from '@/components/error-notice';
import { PatientFinder } from '@/features/front-office/patient-finder';
import { formatDate, fullName } from '@/lib/format';
import { usePatientVisits } from './billing-api';

export function BillingFinder() {
  const [patient, setPatient] = useState<Patient>();
  return (
    <div className="space-y-4">
      <PatientFinder emptyText="No patient found." onChoose={setPatient} />
      {patient && <PatientVisits key={patient.id} patient={patient} />}
    </div>
  );
}

function PatientVisits({ patient }: Readonly<{ patient: Patient }>) {
  const visits = usePatientVisits(patient.id);
  return (
    <section className="rounded-lg bg-accent-soft p-4">
      <h2 className="mb-2 font-semibold">Visits of {fullName(patient)}</h2>
      <ErrorNotice error={visits.error} />
      {visits.data?.length === 0 && (
        <p className="text-muted">No visits yet. The front office starts a visit.</p>
      )}
      <ul>
        {visits.data?.map((visit) => (
          <li key={visit.id}>
            <Link
              href={`/billing/${visit.id}`}
              className="inline-flex min-h-9 items-center font-medium text-accent underline"
            >
              {formatDate(visit.visitDate)}, {visit.doctorName}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
