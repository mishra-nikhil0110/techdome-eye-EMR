'use client';

import { formatPaise } from '@eye-emr/shared';
import type { CounsellingDashboard } from '@eye-emr/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ErrorNotice } from '@/components/error-notice';
import { EyeTag } from '@/components/eye-tag';
import { formatDate } from '@/lib/format';
import { useDashboard } from './counselling-api';
import { STATUS_LABELS } from './labels';

type CounselledPatient = Omit<CounsellingDashboard['followUps'][number], 'followUpDate'>;

const TILES = [
  { key: 'counselled', label: 'Counselled today' },
  { key: 'booked', label: 'Booked' },
  { key: 'pending', label: 'Pending' },
  { key: 'followUpsDue', label: 'Follow-ups due' },
] as const;

export function DashboardTiles() {
  const dashboard = useDashboard();
  return (
    <>
      <ErrorNotice error={dashboard.error} />
      <dl className="grid grid-cols-4 divide-x divide-line rounded-lg border border-line bg-surface">
        {TILES.map((tile) => (
          <div key={tile.key} className="px-5 py-4">
            <dt className="text-muted">{tile.label}</dt>
            <dd className="text-2xl font-semibold">{dashboard.data?.counts[tile.key]}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function DashboardLists() {
  const { data } = useDashboard();
  if (!data) {
    return null;
  }
  return (
    <>
      <DashboardList title="Today's counsellings" emptyText="Nobody has been counselled today.">
        {data.counsellings.map((item) => (
          <PatientRow
            key={item.visitId}
            patient={item}
            middle={STATUS_LABELS[item.status]}
            end={formatPaise(item.netPaise)}
          />
        ))}
      </DashboardList>
      <DashboardList title="Follow-ups due" emptyText="No follow-ups are due.">
        {data.followUps.map((item) => (
          <PatientRow
            key={item.visitId}
            patient={item}
            middle={STATUS_LABELS[item.status]}
            end={formatDate(item.followUpDate)}
          />
        ))}
      </DashboardList>
      <DashboardList title="Upcoming OT list" emptyText="No surgeries are booked.">
        {data.otList.map((item) => (
          <PatientRow
            key={item.visitId}
            patient={item}
            middle={item.surgeonName}
            end={`${formatDate(item.surgeryDate)}, ${item.theatre}, ${item.slotStart}`}
          />
        ))}
      </DashboardList>
    </>
  );
}

interface DashboardListProps {
  readonly title: string;
  readonly emptyText: string;
  readonly children: readonly ReactNode[];
}

function DashboardList({ title, emptyText, children }: DashboardListProps) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children.length === 0 ? (
        <p className="text-muted">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {children}
        </ul>
      )}
    </section>
  );
}

interface PatientRowProps {
  readonly patient: CounselledPatient;
  readonly middle: string;
  readonly end: string;
}

function PatientRow({ patient, middle, end }: PatientRowProps) {
  return (
    <li>
      <Link
        href={`/counselor/${patient.visitId}`}
        className="grid min-h-14 grid-cols-[1.2fr_1.4fr_1fr_1.2fr] items-center gap-4 px-4 hover:bg-accent-soft"
      >
        <span>
          <span className="font-medium">{patient.patientName}</span>{' '}
          <span className="text-sm text-muted">{patient.uhid}</span>
        </span>
        <span>
          {patient.packageName} <EyeTag eye={patient.eye} />
        </span>
        <span className="text-muted">{middle}</span>
        <span className="text-right">{end}</span>
      </Link>
    </li>
  );
}
