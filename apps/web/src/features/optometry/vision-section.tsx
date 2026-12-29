'use client';

import { VISION_KINDS } from '@eye-emr/shared';
import type { VisionReading } from '@eye-emr/shared';
import { useState } from 'react';
import { useAutoSaver } from '@/features/autosave/save-center';
import { saveVision, useRefreshWorkup } from '@/features/workup/workup-api';
import type { WorkupProps } from '@/features/workup/workup-api';

type AcuityField = 'distanceRe' | 'distanceLe' | 'nearRe' | 'nearLe';

const KIND_LABELS: Readonly<Record<VisionReading['kind'], string>> = {
  UNAIDED: 'Unaided',
  PINHOLE: 'Pinhole',
  WITH_GLASSES: 'With glasses',
  BCVA: 'BCVA',
};

const COLUMNS: readonly { field: AcuityField; label: string; tone: string; list: string }[] = [
  { field: 'distanceRe', label: 'Distance RE', tone: 'text-right-eye', list: 'acuity-distance' },
  { field: 'distanceLe', label: 'Distance LE', tone: 'text-left-eye', list: 'acuity-distance' },
  { field: 'nearRe', label: 'Near RE', tone: 'text-right-eye', list: 'acuity-near' },
  { field: 'nearLe', label: 'Near LE', tone: 'text-left-eye', list: 'acuity-near' },
];

const DISTANCE = ['6/5', '6/6', '6/9', '6/12', '6/18', '6/24', '6/36', '6/60', 'CF', 'HM', 'PL'];
const NEAR = ['N5', 'N6', 'N8', 'N10', 'N12', 'N18', 'N24', 'N36'];

export function VisionSection({ workup }: WorkupProps) {
  return (
    <>
      <table className="w-full">
        <thead>
          <tr className="text-left">
            <th scope="col" className="pb-2 font-medium">
              Test
            </th>
            {COLUMNS.map((column) => (
              <th key={column.field} scope="col" className={`pb-2 font-semibold ${column.tone}`}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {VISION_KINDS.map((kind) => (
            <VisionRow
              key={kind}
              visitId={workup.visit.id}
              initial={workup.vision.find((reading) => reading.kind === kind) ?? emptyReading(kind)}
            />
          ))}
        </tbody>
      </table>
      <AcuityOptions id="acuity-distance" values={DISTANCE} />
      <AcuityOptions id="acuity-near" values={NEAR} />
      <p className="mt-3 text-sm text-muted">Type a value or pick one from the list.</p>
    </>
  );
}

const emptyReading = (kind: VisionReading['kind']): VisionReading => ({
  kind,
  distanceRe: null,
  distanceLe: null,
  nearRe: null,
  nearLe: null,
  version: 0,
});

function VisionRow({ visitId, initial }: Readonly<{ visitId: string; initial: VisionReading }>) {
  const [reading, setReading] = useState(initial);
  const refresh = useRefreshWorkup(visitId);
  const saver = useAutoSaver<VisionReading>(
    `vision-${initial.kind}`,
    initial.version,
    async (value, version) => {
      const saved = await saveVision(visitId, { ...value, version });
      void refresh();
      return saved;
    },
  );

  const change = (field: AcuityField, text: string) => {
    const next = { ...reading, [field]: text === '' ? null : text };
    setReading(next);
    saver.queue(next);
  };

  return (
    <tr>
      <th scope="row" className="w-32 py-1 text-left font-medium">
        {KIND_LABELS[initial.kind]}
      </th>
      {COLUMNS.map((column) => (
        <td key={column.field} className="py-1 pr-3">
          <input
            aria-label={`${KIND_LABELS[initial.kind]} ${column.label}`}
            list={column.list}
            maxLength={20}
            value={reading[column.field] ?? ''}
            className="min-h-10 w-full rounded-md border border-control bg-surface px-3"
            onChange={(event) => {
              change(column.field, event.target.value);
            }}
          />
        </td>
      ))}
    </tr>
  );
}

function AcuityOptions({ id, values }: Readonly<{ id: string; values: readonly string[] }>) {
  return (
    <datalist id={id}>
      {values.map((value) => (
        <option key={value} value={value} />
      ))}
    </datalist>
  );
}
