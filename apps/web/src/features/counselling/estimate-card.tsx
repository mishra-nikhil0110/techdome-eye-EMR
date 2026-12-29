'use client';

import { formatPaise } from '@eye-emr/shared';
import type { Estimate, ServiceItem } from '@eye-emr/shared';
import { EyeTag } from '@/components/eye-tag';
import { ConsoleCard } from '@/features/doctor/console-card';
import { ServiceAdder } from '@/features/masters/service-adder';
import type { BookedItem, BookingForm, ChangeBooking } from './booking-form';
import { formatPercent, PercentField } from '@/components/percent-field';

interface EstimateCardProps {
  readonly packageItem: ServiceItem;
  readonly form: BookingForm;
  readonly estimate: Estimate;
  readonly onChange: ChangeBooking;
}

export function EstimateCard({ packageItem, form, estimate, onChange }: EstimateCardProps) {
  const replaceService = (id: string, change: Partial<BookedItem>) => {
    onChange({
      services: form.services.map((item) =>
        item.service.id === id ? { ...item, ...change } : item,
      ),
    });
  };
  const items: readonly BookedItem[] = [
    { service: packageItem, eye: form.eye, discountBps: form.discountBps },
    ...form.services,
  ];
  return (
    <ConsoleCard title="Estimate">
      <table className="w-full text-left">
        <EstimateHead />
        <tbody>
          {items.map((item, index) => (
            <EstimateRow
              key={item.service.id}
              item={item}
              line={estimate.lines[index]}
              onDiscount={(discountBps) => {
                if (index === 0) {
                  onChange({ discountBps });
                } else {
                  replaceService(item.service.id, { discountBps });
                }
              }}
              {...(index > 0 && {
                onRemove: () => {
                  onChange({
                    services: form.services.filter(({ service }) => service.id !== item.service.id),
                  });
                },
              })}
            />
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-ink text-lg font-semibold">
            <td className="pt-3">Total</td>
            <td colSpan={3} className="pt-3 text-right">
              {formatPaise(estimate.netPaise)}
            </td>
          </tr>
        </tfoot>
      </table>
      <ServiceAdder
        addedIds={form.services.map(({ service }) => service.id)}
        onAdd={(service, eye) => {
          onChange({ services: [...form.services, { service, eye, discountBps: 0 }] });
        }}
      />
    </ConsoleCard>
  );
}

function EstimateHead() {
  return (
    <thead className="text-sm text-muted">
      <tr>
        <th className="pb-2 font-medium">Service</th>
        <th className="pb-2 text-right font-medium">Rate</th>
        <th className="pb-2 text-right font-medium">Discount</th>
        <th className="pb-2 text-right font-medium">Net</th>
        <th>
          <span className="sr-only">Remove</span>
        </th>
      </tr>
    </thead>
  );
}

interface EstimateRowProps {
  readonly item: BookedItem;
  readonly line: Estimate['lines'][number] | undefined;
  readonly onDiscount: (bps: number) => void;
  readonly onRemove?: () => void;
}

function EstimateRow({ item, line, onDiscount, onRemove }: EstimateRowProps) {
  const { service, eye, discountBps } = item;
  return (
    <tr className="border-t border-line align-top">
      <td className="py-3">
        <span className="font-medium">{service.name}</span> <EyeTag eye={eye} />
        {line?.needsApproval && (
          <span role="alert" className="block font-medium text-allergy">
            {formatPercent(discountBps)} needs approval. The limit is{' '}
            {formatPercent(service.maxDiscountBps)}.
          </span>
        )}
      </td>
      <td className="py-3 text-right">{formatPaise(line?.ratePaise ?? 0)}</td>
      <td className="py-2 text-right">
        <PercentField
          label={`Discount on ${service.name}`}
          bps={discountBps}
          onChange={onDiscount}
        />
      </td>
      <td className="py-3 text-right font-medium">{formatPaise(line?.netPaise ?? 0)}</td>
      <td className="py-1.5 text-right">
        {onRemove && (
          <button
            type="button"
            aria-label={`Remove ${service.name}`}
            className="min-h-9 text-sm text-muted underline"
            onClick={onRemove}
          >
            Remove
          </button>
        )}
      </td>
    </tr>
  );
}
