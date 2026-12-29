'use client';

import { formatPaise } from '@eye-emr/shared';
import type { VisitBilling } from '@eye-emr/shared';
import { useState } from 'react';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { describePatient, formatDate, fullName } from '@/lib/format';
import { BillView } from './bill-view';
import { useCreateBill, useVisitBilling } from './billing-api';
import { DepositPanel } from './deposit-panel';
import { billTitle } from './labels';

export function VisitBillingConsole({ visitId }: Readonly<{ visitId: string }>) {
  const billing = useVisitBilling(visitId);
  if (!billing.data) {
    return billing.error ? (
      <ErrorNotice error={billing.error} />
    ) : (
      <p className="text-muted">Loading the visit...</p>
    );
  }
  return <VisitBills billing={billing.data} />;
}

function VisitBills({ billing }: Readonly<{ billing: VisitBilling }>) {
  const { visit, bills } = billing;
  const [chosenId, setChosenId] = useState<string>();
  const newBill = useCreateBill(visit.id);
  const openId = chosenId ?? bills.find((bill) => bill.status === 'DRAFT')?.id ?? bills.at(-1)?.id;
  const isOpenListed = bills.some((bill) => bill.id === openId);
  return (
    <>
      <BillingHeader billing={billing} />
      <div className="grid grid-cols-[18rem_minmax(0,1fr)] items-start gap-8">
        <div className="space-y-5">
          <DepositPanel billing={billing} />
          <ToBill billing={billing} />
        </div>
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            {bills.map((bill) => (
              <Button
                key={bill.id}
                variant={bill.id === openId ? 'primary' : 'secondary'}
                aria-pressed={bill.id === openId}
                onClick={() => {
                  setChosenId(bill.id);
                }}
              >
                {billTitle(bill)}, {formatPaise(bill.netPaise)}
              </Button>
            ))}
            <Button
              variant="secondary"
              disabled={newBill.isPending}
              onClick={() => {
                newBill.mutate(undefined, {
                  onSuccess: (bill) => {
                    setChosenId(bill.id);
                  },
                });
              }}
            >
              New bill
            </Button>
          </div>
          <ErrorNotice error={newBill.error} />
          {openId && isOpenListed ? (
            <BillView
              key={openId}
              billId={openId}
              onDiscarded={() => {
                setChosenId(undefined);
              }}
            />
          ) : (
            <p className="text-muted">Start a new bill for this visit.</p>
          )}
        </div>
      </div>
    </>
  );
}

function ToBill({ billing }: Readonly<{ billing: VisitBilling }>) {
  const { toBill, visit } = billing;
  const emptyText = visit.signedAt ? 'Nothing left to bill.' : 'The doctor has not signed yet.';
  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h2 className="mb-3 text-lg font-semibold">Still to bill</h2>
      {toBill.length === 0 ? (
        <p className="text-muted">{emptyText}</p>
      ) : (
        <ul className="space-y-1">
          {toBill.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function BillingHeader({ billing }: Readonly<{ billing: VisitBilling }>) {
  const { patient, visit } = billing;
  return (
    <header className="sticky top-0 z-10 -mx-8 -mt-7 mb-7 flex min-h-16 items-center border-b border-line bg-surface px-8 py-3">
      <div>
        <p className="text-lg leading-tight font-semibold">{fullName(patient)}</p>
        <p className="text-sm text-muted">
          {describePatient(patient)}. UHID {patient.uhid}. {visit.doctorName}
        </p>
      </div>
      <p className="ml-auto font-medium">Visit on {formatDate(visit.visitDate)}</p>
    </header>
  );
}
