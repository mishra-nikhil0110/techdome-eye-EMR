import { formatDioptre, nearRxFrom } from '@eye-emr/shared';
import type { EyeRx, Workup } from '@eye-emr/shared';
import type { ReactNode } from 'react';
import { EyeTag } from '@/components/eye-tag';
import type { WorkupProps } from './workup-api';

export function WorkupSummary({ workup }: WorkupProps) {
  const bcva = workup.vision.find((reading) => reading.kind === 'BCVA');
  const iop = workup.iop.at(-1);
  return (
    <aside aria-label="Visit summary" className="rounded-lg border border-line bg-surface p-5">
      <h2 className="mb-4 text-lg font-semibold">This visit</h2>
      <dl className="space-y-4">
        <SummaryItem label="Complaints">
          {workup.complaints.map((complaint) => (
            <p key={complaint.id}>
              {complaint.name}
              {complaint.site && ' '}
              <EyeTag eye={complaint.site} />, {complaint.durationValue} {complaint.durationUnit}
            </p>
          ))}
        </SummaryItem>
        <SummaryItem label="History">
          {workup.history.map((entry) => (
            <p key={entry.id}>
              {entry.condition}
              {entry.relation && ` (${entry.relation})`}
            </p>
          ))}
        </SummaryItem>
        <SummaryItem label="BCVA">{bcva && <BothEyes {...acuity(bcva)} />}</SummaryItem>
        <SummaryItem label="Glass Rx">
          {workup.glassRx && (
            <BothEyes re={describeRx(workup.glassRx.re)} le={describeRx(workup.glassRx.le)} />
          )}
        </SummaryItem>
        <SummaryItem label="Corrected IOP">
          {iop && <BothEyes re={pressure(iop, 'Re')} le={pressure(iop, 'Le')} />}
        </SummaryItem>
      </dl>
    </aside>
  );
}

function SummaryItem({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  const isEmpty = !children || (Array.isArray(children) && children.length === 0);
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd>{isEmpty ? <span className="text-muted">Not recorded</span> : children}</dd>
    </div>
  );
}

function BothEyes({ re, le }: Readonly<{ re: string; le: string }>) {
  return (
    <>
      <p>
        <EyeTag eye="RE" /> {re}
      </p>
      <p>
        <EyeTag eye="LE" /> {le}
      </p>
    </>
  );
}

const EMPTY = 'not recorded';

const acuity = (bcva: Workup['vision'][number]) => ({
  re: [bcva.distanceRe, bcva.nearRe].filter(Boolean).join(', ') || EMPTY,
  le: [bcva.distanceLe, bcva.nearLe].filter(Boolean).join(', ') || EMPTY,
});

const pressure = (iop: Workup['iop'][number], eye: 'Re' | 'Le'): string => {
  const corrected = iop[`corrected${eye}`];
  const measured = eye === 'Re' ? iop.re : iop.le;
  return corrected?.toFixed(1) ?? (measured === null ? EMPTY : `${String(measured)} uncorrected`);
};

function describeRx(eye: EyeRx): string {
  if (eye.sph === null) {
    return EMPTY;
  }
  const near = nearRxFrom(eye);
  const distance = describeLens(eye.sph, eye.cyl, eye.axis);
  const nearSph = eye.nearSph ?? near.sph;
  if (nearSph === null) {
    return distance;
  }
  const nearText = describeLens(nearSph, eye.nearCyl ?? near.cyl, eye.nearAxis ?? near.axis);
  return `${distance}, near ${nearText}`;
}

function describeLens(sph: number, cyl: number | null, axis: number | null): string {
  if (!cyl) {
    return formatDioptre(sph);
  }
  return `${formatDioptre(sph)} / ${formatDioptre(cyl)} × ${axis === null ? '?' : String(axis)}`;
}
