'use client';

import type { Workup } from '@eye-emr/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { fetchQueue } from '@/features/queue/queue-api';

const REFRESH_MS = 5_000;

export function NextPatient({ visit }: Readonly<{ visit: Workup['visit'] }>) {
  const queue = useQuery({ queryKey: ['queue'], queryFn: fetchQueue, refetchInterval: REFRESH_MS });
  const next = queue.data?.entries.find(
    (entry) =>
      entry.stage === 'DOCTOR' &&
      entry.visitId !== visit.id &&
      entry.doctorName === visit.doctorName,
  );
  return (
    <Link
      href={next ? `/doctor/${next.visitId}` : '/doctor'}
      className="flex min-h-9 items-center rounded-md border border-line px-4 font-medium hover:bg-accent-soft"
    >
      {next ? `Next patient: ${next.patientName}` : 'Back to my patients'}
    </Link>
  );
}
