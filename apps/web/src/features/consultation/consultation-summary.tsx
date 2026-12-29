import type { Consultation } from '@eye-emr/shared';
import type { ReactNode } from 'react';
import { EyeTag } from '@/components/eye-tag';
import { formatDate } from '@/lib/format';

export function ConsultationSummary({ consultation }: Readonly<{ consultation: Consultation }>) {
  const { diagnoses, medicines, orders, surgeryAdvice, review } = consultation;
  return (
    <div className="space-y-6">
      <SummaryBlock title="Diagnosis" isEmpty={diagnoses.length === 0}>
        {diagnoses.map((diagnosis) => (
          <li key={diagnosis.id}>
            {diagnosis.name} <EyeTag eye={diagnosis.eye} />{' '}
            <span className="text-muted">
              {diagnosis.icdCode}
              {diagnosis.isPrimary && ', primary'}
            </span>
          </li>
        ))}
      </SummaryBlock>
      <SummaryBlock title="Medicines" isEmpty={medicines.length === 0}>
        {medicines.map((medicine) => (
          <li key={medicine.id}>
            <span className="font-medium">{medicine.name}</span> <EyeTag eye={medicine.eye} />
            <span className="block text-muted">{describeDose(medicine)}</span>
          </li>
        ))}
      </SummaryBlock>
      <SummaryBlock title="Investigations" isEmpty={orders.length === 0}>
        {orders.map((order) => (
          <li key={order.id}>
            {order.name} <EyeTag eye={order.eye} />
          </li>
        ))}
      </SummaryBlock>
      <SummaryBlock title="Surgery advised" isEmpty={!surgeryAdvice}>
        {surgeryAdvice && (
          <li>
            {surgeryAdvice.packageName} <EyeTag eye={surgeryAdvice.eye} />,{' '}
            {surgeryAdvice.priority === 'URGENT' ? 'urgent' : 'routine'}
          </li>
        )}
      </SummaryBlock>
      <SummaryBlock title="Review" isEmpty={false}>
        <li>{formatDate(review.date)}</li>
      </SummaryBlock>
    </div>
  );
}

interface SummaryBlockProps {
  readonly title: string;
  readonly isEmpty: boolean;
  readonly children: ReactNode;
}

function SummaryBlock({ title, isEmpty, children }: SummaryBlockProps) {
  return (
    <section>
      <h2 className="mb-1 text-lg font-semibold">{title}</h2>
      {isEmpty ? <p className="text-muted">None</p> : <ul className="space-y-1.5">{children}</ul>}
    </section>
  );
}

const FREQUENCIES: Readonly<Record<string, string>> = {
  OD: 'once a day',
  BD: 'twice a day',
  TDS: '3 times a day',
  QID: '4 times a day',
  HS: 'at bedtime',
  SOS: 'when needed',
};

type Dose = Pick<Consultation['medicines'][number], 'dose' | 'frequency' | 'days'>;

export const describeDose = ({ dose, frequency, days }: Dose): string =>
  `${dose}, ${FREQUENCIES[frequency.toUpperCase()] ?? frequency}, for ${String(days)} ${days === 1 ? 'day' : 'days'}`;
