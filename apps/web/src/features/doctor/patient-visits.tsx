'use client';

import type { Workup } from '@eye-emr/shared';
import Link from 'next/link';
import { ErrorNotice } from '@/components/error-notice';
import { usePatientVisits } from '@/features/patient/patient-visits-api';
import { STAGE_LABELS } from '@/features/queue/stages';
import { formatDate } from '@/lib/format';

type OpenVisit = Workup['visit'];

export function PatientVisits({ visit }: Readonly<{ visit: OpenVisit }>) {
  const visits = usePatientVisits(visit.patientId);
  return (
    <nav aria-label="All visits" className="rounded-lg border border-line bg-surface p-5">
      <h2 className="mb-2 text-lg font-semibold">All visits</h2>
      <ErrorNotice error={visits.error} />
      <ul>
        {visits.data?.map((item) => (
          <li key={item.id}>
            <Link
              href={`/doctor/${item.id}`}
              aria-current={item.id === visit.id ? 'page' : undefined}
              className="block rounded-md px-2 py-1.5 hover:bg-accent-soft aria-[current=page]:bg-accent-soft"
            >
              <span className="block font-medium">{formatDate(item.visitDate)}</span>
              <span className="block text-sm text-muted">
                {item.doctorName}, {item.signedAt ? 'signed' : STAGE_LABELS[item.stage]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
