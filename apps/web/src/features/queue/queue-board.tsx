'use client';

import { QUEUE_STAGES } from '@eye-emr/shared';
import type { QueueEntry, QueueStage } from '@eye-emr/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ErrorNotice } from '@/components/error-notice';
import { formatTime, formatWait, minutesBetween } from '@/lib/format';
import { SESSION_KEY, fetchSession } from '@/features/session/session-api';
import { visitPathFor } from '@/features/shell/navigation';
import { CarriedOver } from './carried-over';
import { fetchQueue } from './queue-api';
import { STAGE_LABELS } from './stages';

const REFRESH_MS = 5_000;

export function QueueBoard() {
  const queue = useQuery({
    queryKey: ['queue'],
    queryFn: fetchQueue,
    refetchInterval: REFRESH_MS,
  });
  const { data } = queue;
  return (
    <section>
      <div className="mb-5 flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">Today&apos;s queue</h1>
        {data && <p className="text-sm text-muted">Updated {formatTime(data.asOf)}</p>}
      </div>
      <ErrorNotice error={queue.error} />
      {queue.isPending && <p className="text-muted">Loading the queue...</p>}
      {data && (
        <div className="grid grid-cols-5 divide-x divide-line rounded-lg border border-line bg-surface">
          {QUEUE_STAGES.map((stage) => (
            <QueueLane
              key={stage}
              stage={stage}
              asOf={data.asOf}
              entries={data.entries.filter((entry) => entry.stage === stage)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

interface QueueLaneProps {
  readonly stage: QueueStage;
  readonly asOf: string;
  readonly entries: readonly QueueEntry[];
}

function QueueLane({ stage, asOf, entries }: QueueLaneProps) {
  return (
    <section aria-label={STAGE_LABELS[stage]} className="min-h-[60vh]">
      <h2 className="flex items-baseline justify-between border-b border-line px-4 py-3 font-semibold">
        {STAGE_LABELS[stage]}
        <span className="font-normal text-muted">{entries.length}</span>
      </h2>
      <ul className="divide-y divide-line">
        {entries.map((entry) => (
          <li key={entry.visitId}>
            <QueueCard entry={entry} asOf={asOf} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function QueueCard({ entry, asOf }: Readonly<{ entry: QueueEntry; asOf: string }>) {
  const session = useQuery({ queryKey: SESSION_KEY, queryFn: fetchSession, staleTime: 60_000 });
  const isDone = entry.stage === 'DONE';
  const wait = formatWait(minutesBetween(entry.stageEnteredAt, asOf));
  return (
    <Link
      href={visitPathFor(session.data?.role, entry.visitId)}
      className="block px-4 py-3 hover:bg-accent-soft"
    >
      <span className="block font-medium">{entry.patientName}</span>
      <span className="block text-sm text-muted">{entry.uhid}</span>
      <span className="block text-sm text-muted">{entry.doctorName}</span>
      <CarriedOver entry={entry} asOf={asOf} />
      <span className="mt-1 block text-sm">
        {isDone ? `Finished ${formatTime(entry.stageEnteredAt)}` : `Waiting ${wait}`}
      </span>
    </Link>
  );
}
