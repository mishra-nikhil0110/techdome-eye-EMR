'use client';

import type { QueueEntry, QueueStage } from '@eye-emr/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ErrorNotice } from '@/components/error-notice';
import { formatTime, formatWait, minutesBetween } from '@/lib/format';
import { CarriedOver } from './carried-over';
import { fetchQueue } from './queue-api';

const REFRESH_MS = 5_000;

interface WorklistProps {
  readonly title: string;
  readonly basePath: string;
  readonly intro?: ReactNode;
  readonly children?: ReactNode;
  readonly groups: readonly {
    readonly stage: QueueStage;
    readonly label: string;
    readonly emptyText: string;
  }[];
}

export function Worklist({ title, basePath, groups, intro, children }: WorklistProps) {
  const queue = useQuery({ queryKey: ['queue'], queryFn: fetchQueue, refetchInterval: REFRESH_MS });
  return (
    <div className="max-w-4xl space-y-8">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {intro}
      <ErrorNotice error={queue.error} />
      {queue.data &&
        groups.map((group) => (
          <section key={group.stage}>
            <h2 className="mb-3 text-lg font-semibold">{group.label}</h2>
            <PatientLinks
              entries={queue.data.entries.filter((entry) => entry.stage === group.stage)}
              asOf={queue.data.asOf}
              basePath={basePath}
              emptyText={group.emptyText}
            />
          </section>
        ))}
      {children}
    </div>
  );
}

const describeTiming = ({ stage, stageEnteredAt }: QueueEntry, asOf: string): string =>
  stage === 'DONE'
    ? `Finished ${formatTime(stageEnteredAt)}`
    : formatWait(minutesBetween(stageEnteredAt, asOf));

interface PatientLinksProps {
  readonly entries: readonly QueueEntry[];
  readonly asOf: string;
  readonly basePath: string;
  readonly emptyText: string;
}

function PatientLinks({ entries, asOf, basePath, emptyText }: PatientLinksProps) {
  if (entries.length === 0) {
    return <p className="text-muted">{emptyText}</p>;
  }
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
      {entries.map((entry) => (
        <li key={entry.visitId}>
          <Link
            href={`${basePath}/${entry.visitId}`}
            className="grid min-h-14 grid-cols-[1fr_1fr_auto] items-center gap-4 px-4 hover:bg-accent-soft"
          >
            <span>
              <span className="font-medium">{entry.patientName}</span>{' '}
              <span className="text-sm text-muted">{entry.uhid}</span>
              <CarriedOver entry={entry} asOf={asOf} />
            </span>
            <span className="text-muted">{entry.doctorName}</span>
            <span>{describeTiming(entry, asOf)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
