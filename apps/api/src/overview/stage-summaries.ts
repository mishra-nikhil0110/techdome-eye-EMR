import { formatPaise } from '@eye-emr/shared';
import type { Consultation, StageSummary, VisitBilling, Workup } from '@eye-emr/shared';

const withEye = (name: string, eye: string | null): string => (eye ? `${name} (${eye})` : name);

const pressure = (value: number | null): string => value?.toFixed(1) ?? 'not measured';

export function summarizeWorkup({ complaints, glassRx, iop }: Workup): StageSummary {
  const reading = iop.at(-1);
  return {
    stage: 'OPTOM',
    lines: [
      ...complaints.map(({ name, site }) => withEye(name, site)),
      ...(glassRx ? ['Glass prescription recorded'] : []),
      ...(reading
        ? [
            `Corrected IOP: RE ${pressure(reading.correctedRe)}, LE ${pressure(reading.correctedLe)}`,
          ]
        : []),
    ],
  };
}

export function summarizeConsultation(consultation: Consultation): StageSummary {
  const { diagnoses, medicines, orders, surgeryAdvice } = consultation;
  return {
    stage: 'DOCTOR',
    lines: [
      ...diagnoses.map(({ name, eye }) => withEye(name, eye)),
      ...medicines.map(({ name, eye }) => withEye(name, eye)),
      ...orders.map(({ name, eye }) => `Ordered ${withEye(name, eye)}`),
      ...(surgeryAdvice
        ? [`Advised ${withEye(surgeryAdvice.packageName, surgeryAdvice.eye)}`]
        : []),
    ],
  };
}

export const summarizeBilling = ({ bills, receipts }: VisitBilling): StageSummary => ({
  stage: 'BILLING',
  lines: [
    ...receipts.map(({ number, amountPaise }) => `${number}: ${formatPaise(amountPaise)} advance`),
    ...bills.map(({ number, netPaise }) => `${number ?? 'Draft bill'}: ${formatPaise(netPaise)}`),
  ],
});
