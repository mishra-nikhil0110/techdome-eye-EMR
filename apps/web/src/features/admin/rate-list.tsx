'use client';

import { BED_CATEGORIES, rankByName } from '@eye-emr/shared';
import type { AdminService } from '@eye-emr/shared';
import { useState } from 'react';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { PercentField } from '@/components/percent-field';
import { TextField } from '@/components/text-field';
import { BED_LABELS } from '@/features/counselling/labels';
import { useSaveRates, useServices } from './admin-api';
import { RateInput } from './rate-input';
import { hasAllRates, toRatesForm, toRatesInput } from './service-form-state';

export function RateList() {
  const services = useServices();
  const [filter, setFilter] = useState('');
  return (
    <div className="space-y-4">
      <div className="max-w-md">
        <TextField
          label="Find a service"
          type="search"
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value);
          }}
        />
      </div>
      <p className="text-muted">
        Rates are in rupees. New bills use a changed rate at once. Saved bills keep their price.
      </p>
      <ErrorNotice error={services.error} />
      <table className="w-full rounded-lg bg-surface text-left">
        <thead className="text-sm text-muted">
          <tr>
            <th className="p-3 font-medium">Service</th>
            {BED_CATEGORIES.map((bed) => (
              <th key={bed} className="p-3 text-right font-medium">
                {BED_LABELS[bed]}
              </th>
            ))}
            <th className="p-3 text-right font-medium">Max discount</th>
            <th>
              <span className="sr-only">Save</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rankByName(services.data ?? [], filter).map((service) => (
            <RateRow
              key={`${service.id}-${JSON.stringify(toRatesForm(service))}`}
              service={service}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RateRow({ service }: Readonly<{ service: AdminService }>) {
  const original = toRatesForm(service);
  const [form, setForm] = useState(original);
  const save = useSaveRates(service.id);
  const isChanged = JSON.stringify(form) !== JSON.stringify(original);
  return (
    <tr className="border-t border-line">
      <td className="p-3">
        <span className="font-medium">{service.name}</span>
        <span className="block text-sm text-muted">
          {service.code}
          {!service.isActive && ', inactive'}
        </span>
        <ErrorNotice error={save.error} />
      </td>
      {BED_CATEGORIES.map((bed) => (
        <td key={bed} className="p-3 text-right">
          <RateInput
            label={`${service.name} ${BED_LABELS[bed]} rate`}
            value={form.rates[bed]}
            onChange={(rate) => {
              setForm({ ...form, rates: { ...form.rates, [bed]: rate } });
            }}
          />
        </td>
      ))}
      <td className="p-3 text-right">
        <PercentField
          label={`${service.name} max discount`}
          bps={form.maxDiscountBps}
          onChange={(maxDiscountBps) => {
            setForm({ ...form, maxDiscountBps });
          }}
        />
      </td>
      <td className="p-3 text-right">
        <Button
          variant={isChanged ? 'primary' : 'secondary'}
          aria-label={`Save ${service.name} rates`}
          disabled={!isChanged || !hasAllRates(form) || save.isPending}
          onClick={() => {
            save.mutate(toRatesInput(form));
          }}
        >
          Save
        </Button>
      </td>
    </tr>
  );
}
