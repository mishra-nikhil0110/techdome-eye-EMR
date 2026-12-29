'use client';

import { nearRxFrom } from '@eye-emr/shared';
import type { EyeRx } from '@eye-emr/shared';
import { useState } from 'react';
import { useAutoSaver } from '@/features/autosave/save-center';
import { saveGlassRx, useRefreshWorkup } from '@/features/workup/workup-api';
import type { WorkupProps } from '@/features/workup/workup-api';
import { isGlassValid, LENS_KINDS, readEye, toGlassText } from './glass-rx-form';
import type { EyeText, GlassText } from './glass-rx-form';
import { LensInput } from './lens-input';

type EyeKey = keyof GlassText;
type ChangeField = (field: keyof EyeRx, text: string) => void;

export function GlassRxSection({ workup }: WorkupProps) {
  const visitId = workup.visit.id;
  const [text, setText] = useState(() => toGlassText(workup.glassRx));
  const refresh = useRefreshWorkup(visitId);
  const saver = useAutoSaver<GlassText>(
    'glass-rx',
    workup.glassRx?.version ?? 0,
    async ({ re, le }, version) => {
      const saved = await saveGlassRx(visitId, { re: readEye(re), le: readEye(le), version });
      void refresh();
      return saved;
    },
  );

  const changeEye =
    (eye: EyeKey): ChangeField =>
    (field, value) => {
      if (text[eye][field] === value) {
        return;
      }
      const next = { ...text, [eye]: { ...text[eye], [field]: value } };
      setText(next);
      if (isGlassValid(next)) {
        saver.queue(next);
      }
    };

  return (
    <div className="grid grid-cols-2 gap-8">
      <EyeForm eye="RE" text={text.re} onChange={changeEye('re')} />
      <EyeForm eye="LE" text={text.le} onChange={changeEye('le')} />
      <p className="col-span-2 text-sm text-muted">
        Near fills in from distance and add. Type over it to change it, or clear it to go back to
        AUTO. Arrow keys step by 0.25.
      </p>
    </div>
  );
}

interface EyeFormProps {
  readonly eye: 'RE' | 'LE';
  readonly text: EyeText;
  readonly onChange: ChangeField;
}

function EyeForm({ eye, text, onChange }: EyeFormProps) {
  const near = nearRxFrom(readEye(text));
  const isRight = eye === 'RE';
  const input = (
    label: string,
    field: keyof EyeRx,
    measure: 'sph' | 'cyl' | 'axis',
    autoValue?: number | null,
  ) => (
    <LensInput
      label={`${eye} ${label}`}
      kind={LENS_KINDS[field]}
      measure={measure}
      text={text[field]}
      {...(autoValue !== undefined && { autoValue })}
      onChange={(value) => {
        onChange(field, value);
      }}
    />
  );
  return (
    <section className={`border-t-2 pt-3 ${isRight ? 'border-right-eye' : 'border-left-eye'}`}>
      <h3 className={`mb-3 font-semibold ${isRight ? 'text-right-eye' : 'text-left-eye'}`}>
        {isRight ? 'Right eye (RE)' : 'Left eye (LE)'}
      </h3>
      <div className="grid grid-cols-[4.5rem_repeat(3,1fr)] items-start gap-x-2 gap-y-2.5">
        <span />
        <span className="text-sm text-muted">Sph</span>
        <span className="text-sm text-muted">Cyl</span>
        <span className="text-sm text-muted">Axis</span>
        <RowLabel text="Distance" />
        {input('distance sph', 'sph', 'sph')}
        {input('distance cyl', 'cyl', 'cyl')}
        {input('distance axis', 'axis', 'axis')}
        <RowLabel text="Add" />
        {input('add', 'add', 'sph')}
        <span className="col-span-2" />
        <RowLabel text="Near" note="AUTO" />
        {input('near sph', 'nearSph', 'sph', near.sph)}
        {input('near cyl', 'nearCyl', 'cyl', near.cyl)}
        {input('near axis', 'nearAxis', 'axis', near.axis)}
      </div>
    </section>
  );
}

function RowLabel({ text, note }: Readonly<{ text: string; note?: string }>) {
  return (
    <span className="pt-2 font-medium">
      {text}
      {note && <span className="ml-1 rounded bg-auto px-1 text-xs">{note}</span>}
    </span>
  );
}
