'use client';

import { addIopSchema, correctedIop, IOP_METHODS, isOutOfRange } from '@eye-emr/shared';
import type { AddIopInput, Workup } from '@eye-emr/shared';
import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { SelectField, TextField } from '@/components/text-field';
import { addIop, removeIop, useWorkupChange } from '@/features/workup/workup-api';
import type { WorkupProps } from '@/features/workup/workup-api';
import { formatTime } from '@/lib/format';

const METHOD_LABELS: Readonly<Record<AddIopInput['method'], string>> = {
  NCT: 'NCT',
  GAT: 'GAT',
  ICARE: 'iCare',
  SCHIOTZ: 'Schiotz',
  DIGITAL: 'Digital',
};

const EMPTY = { re: '', le: '', cctRe: '', cctLe: '' };
type Measures = typeof EMPTY;

const FIELDS: readonly { field: keyof Measures; label: string }[] = [
  { field: 're', label: 'IOP RE' },
  { field: 'le', label: 'IOP LE' },
  { field: 'cctRe', label: 'CCT RE' },
  { field: 'cctLe', label: 'CCT LE' },
];

const toNumber = (text: string): number | null => (text === '' ? null : Number(text));
const show = (value: number | null): string => (value === null ? '' : value.toFixed(1));

export function IopSection({ workup }: WorkupProps) {
  const visitId = workup.visit.id;
  const add = useWorkupChange(visitId, addIop(visitId));
  const remove = useWorkupChange(visitId, removeIop(visitId));
  const [formNumber, setFormNumber] = useState(0);
  return (
    <div className="space-y-6">
      <IopForm
        key={formNumber}
        isSaving={add.isPending}
        onAdd={(input) => {
          add.mutate(input, {
            onSuccess: () => {
              setFormNumber((current) => current + 1);
            },
          });
        }}
      />
      <ErrorNotice error={add.error ?? remove.error} />
      <IopTable readings={workup.iop} onRemove={remove.mutate} />
    </div>
  );
}

interface IopFormProps {
  readonly isSaving: boolean;
  readonly onAdd: (input: AddIopInput) => void;
}

function IopForm({ isSaving, onAdd }: IopFormProps) {
  const [time, setTime] = useState(() => formatTime(new Date().toISOString()));
  const [method, setMethod] = useState<AddIopInput['method']>('NCT');
  const [measures, setMeasures] = useState(EMPTY);
  const [re, le] = [toNumber(measures.re), toNumber(measures.le)];
  const [cctRe, cctLe] = [toNumber(measures.cctRe), toNumber(measures.cctLe)];
  const input = addIopSchema.safeParse({ time, method, re, le, cctRe, cctLe });

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (input.success) {
      onAdd(input.data);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-[8rem_8rem_repeat(4,1fr)] gap-3">
        <TextField
          label="Time"
          type="time"
          value={time}
          onChange={(event) => {
            setTime(event.target.value);
          }}
        />
        <MethodField value={method} onChange={setMethod} />
        {FIELDS.map(({ field, label }) => (
          <TextField
            key={field}
            label={label}
            inputMode="decimal"
            value={measures[field]}
            onChange={(event) => {
              const text = event.target.value.replaceAll(/[^\d.]/g, '');
              setMeasures({ ...measures, [field]: text });
            }}
          />
        ))}
      </div>
      <div className="flex items-center gap-6">
        <p>
          Corrected <AutoValue eye="RE" value={correctedIop(re, cctRe)} />{' '}
          <AutoValue eye="LE" value={correctedIop(le, cctLe)} />
        </p>
        <Button type="submit" disabled={!input.success || isSaving}>
          Add reading
        </Button>
      </div>
    </form>
  );
}

interface MethodFieldProps {
  readonly value: AddIopInput['method'];
  readonly onChange: (method: AddIopInput['method']) => void;
}

function MethodField({ value, onChange }: MethodFieldProps) {
  return (
    <SelectField
      label="Method"
      value={value}
      onChange={(event) => {
        onChange(IOP_METHODS.find((option) => option === event.target.value) ?? value);
      }}
    >
      {IOP_METHODS.map((option) => (
        <option key={option} value={option}>
          {METHOD_LABELS[option]}
        </option>
      ))}
    </SelectField>
  );
}

function AutoValue({ eye, value }: Readonly<{ eye: string; value: number | null }>) {
  return (
    <span className="ml-1 inline-block rounded bg-auto px-2 py-1">
      {eye} {value === null ? 'AUTO' : show(value)}
    </span>
  );
}

interface IopTableProps {
  readonly readings: Workup['iop'];
  readonly onRemove: (id: string) => void;
}

function IopTable({ readings, onRemove }: IopTableProps) {
  if (readings.length === 0) {
    return <p className="text-muted">No pressure recorded.</p>;
  }
  return (
    <table className="w-full rounded-md border border-line bg-surface text-left">
      <thead className="text-sm text-muted">
        <tr>
          {['Time', 'Method', 'RE', 'LE', 'CCT RE', 'CCT LE', 'Corrected RE', 'Corrected LE'].map(
            (heading) => (
              <th key={heading} scope="col" className="px-3 py-2 font-medium">
                {heading}
              </th>
            ),
          )}
          <th scope="col">
            <span className="sr-only">Remove</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {readings.map((reading) => (
          <tr key={reading.id} className="border-t border-line">
            <td className="px-3 py-2">{formatTime(reading.measuredAt)}</td>
            <td className="px-3">{METHOD_LABELS[reading.method]}</td>
            <MeasuredCell measure="iop" value={reading.re} />
            <MeasuredCell measure="iop" value={reading.le} />
            <MeasuredCell measure="cct" value={reading.cctRe} />
            <MeasuredCell measure="cct" value={reading.cctLe} />
            <td className="bg-auto px-3 font-semibold">{show(reading.correctedRe)}</td>
            <td className="bg-auto px-3 font-semibold">{show(reading.correctedLe)}</td>
            <td className="px-3">
              <button
                type="button"
                aria-label={`Remove the ${formatTime(reading.measuredAt)} reading`}
                className="min-h-9 text-sm text-muted underline"
                onClick={() => {
                  onRemove(reading.id);
                }}
              >
                Remove
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MeasuredCell({
  measure,
  value,
}: Readonly<{ measure: 'iop' | 'cct'; value: number | null }>) {
  return (
    <td className="px-3">
      {value}
      {isOutOfRange(measure, value) && <span className="block text-sm font-medium">Check</span>}
    </td>
  );
}
