'use client';

import { formatPaise, priceLine } from '@eye-emr/shared';
import { Button } from '@/components/button';
import { EyeTag } from '@/components/eye-tag';
import { formatPercent, PercentField } from '@/components/percent-field';
import { ConsoleCard } from '@/features/doctor/console-card';
import { ServiceAdder } from '@/features/masters/service-adder';
import { toFormLine } from './bill-form';
import type { BillForm, ChangeBill, FormLine } from './bill-form';
import type { BillStep } from './billing-api';

const MAX_QUANTITY = 99;

interface LinesCardProps {
  readonly form: BillForm;
  readonly isBusy: boolean;
  readonly onChange: ChangeBill;
  readonly onPull: (step: Extract<BillStep, 'investigations' | 'package'>) => void;
}

export function LinesCard({ form, isBusy, onChange, onPull }: LinesCardProps) {
  const { lines, bedCategory } = form;
  return (
    <ConsoleCard title="Services">
      <div className="flex gap-3">
        <Button
          variant="secondary"
          disabled={isBusy}
          onClick={() => {
            onPull('investigations');
          }}
        >
          Get investigations
        </Button>
        <Button
          variant="secondary"
          disabled={isBusy}
          onClick={() => {
            onPull('package');
          }}
        >
          Get package
        </Button>
      </div>
      {lines.length === 0 ? (
        <p className="text-muted">No services yet.</p>
      ) : (
        <LinesTable lines={lines} onChange={onChange} />
      )}
      <ServiceAdder
        addedIds={lines.map((line) => line.serviceId)}
        onAdd={(service, eye) => {
          onChange({ lines: [...lines, toFormLine(service, eye, bedCategory)] });
        }}
      />
    </ConsoleCard>
  );
}

function LinesTable({
  lines,
  onChange,
}: Pick<LinesCardProps, 'onChange'> & Pick<BillForm, 'lines'>) {
  return (
    <table className="w-full text-left">
      <thead className="text-sm text-muted">
        <tr>
          <th className="pb-2 font-medium">Service</th>
          <th className="pb-2 text-right font-medium">Rate</th>
          <th className="pb-2 text-right font-medium">Qty</th>
          <th className="pb-2 text-right font-medium">Discount</th>
          <th className="pb-2 text-right font-medium">Net</th>
          <th>
            <span className="sr-only">Remove</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line) => (
          <LineRow
            key={line.serviceId}
            line={line}
            onChange={(change) => {
              onChange({
                lines: lines.map((item) =>
                  item.serviceId === line.serviceId ? { ...item, ...change } : item,
                ),
              });
            }}
            onRemove={() => {
              onChange({ lines: lines.filter((item) => item.serviceId !== line.serviceId) });
            }}
          />
        ))}
      </tbody>
    </table>
  );
}

interface LineRowProps {
  readonly line: FormLine;
  readonly onChange: (change: Partial<FormLine>) => void;
  readonly onRemove: () => void;
}

function LineRow({ line, onChange, onRemove }: LineRowProps) {
  const { netPaise, needsApproval } = priceLine(line);
  return (
    <tr className="border-t border-line align-top">
      <td className="py-3">
        <span className="font-medium">{line.serviceName}</span> <EyeTag eye={line.eye} />
        {needsApproval && (
          <span role="alert" className="block font-medium text-allergy">
            {formatPercent(line.discountBps)} needs approval. The limit is{' '}
            {formatPercent(line.maxDiscountBps)}.
          </span>
        )}
      </td>
      <td className="py-3 text-right">{formatPaise(line.ratePaise)}</td>
      <td className="py-2 text-right">
        <input
          type="number"
          min={1}
          max={MAX_QUANTITY}
          aria-label={`Quantity of ${line.serviceName}`}
          value={line.quantity}
          className="min-h-9 w-16 rounded-md border border-control bg-surface px-2 text-right"
          onChange={(event) => {
            const quantity = Math.trunc(event.target.valueAsNumber || 1);
            onChange({ quantity: Math.min(MAX_QUANTITY, Math.max(1, quantity)) });
          }}
        />
      </td>
      <td className="py-2 text-right">
        <PercentField
          label={`Discount on ${line.serviceName}`}
          bps={line.discountBps}
          onChange={(discountBps) => {
            onChange({ discountBps });
          }}
        />
      </td>
      <td className="py-3 text-right font-medium">{formatPaise(netPaise)}</td>
      <td className="py-1.5 text-right">
        <button
          type="button"
          aria-label={`Remove ${line.serviceName}`}
          className="min-h-9 text-sm text-muted underline"
          onClick={onRemove}
        >
          Remove
        </button>
      </td>
    </tr>
  );
}
