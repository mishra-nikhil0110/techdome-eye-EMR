import type { BillForm } from './bill-form';
import { findSaveProblem, toInput, totalsOf } from './bill-form';

const form: BillForm = {
  bedCategory: 'PRIVATE',
  autoAdjustAdvance: true,
  lines: [
    {
      serviceId: 'mics',
      serviceName: 'MICS',
      eye: 'LE',
      quantity: 1,
      ratePaise: 4_800_000,
      maxDiscountBps: 1_000,
      discountBps: 1_000,
    },
  ],
  payments: [
    { key: 0, payMode: 'CASH', amount: '20000', reference: '' },
    { key: 1, payMode: 'UPI', amount: '16000', reference: '' },
  ],
};

const problemOf = (value: BillForm) => findSaveProblem(value, totalsOf(value, 700_000));

describe('bill form', () => {
  it('uses the advance and blocks payments that do not match', () => {
    expect(totalsOf(form, 700_000)).toMatchObject({ netPaise: 4_320_000, payablePaise: 3_620_000 });
    expect(problemOf(form)).toContain('₹36,200');
  });

  it('allows the bill once the payments match', () => {
    const [cash] = form.payments;
    const payments = [
      ...(cash ? [cash] : []),
      { key: 1, payMode: 'UPI' as const, amount: '16200', reference: '' },
    ];
    expect(problemOf({ ...form, payments })).toBeUndefined();
  });

  it('holds a discount above the limit for approval', () => {
    const lines = form.lines.map((line) => ({ ...line, discountBps: 1_500 }));
    expect(problemOf({ ...form, lines })).toContain('Pending approval');
  });

  it('leaves out empty payment rows', () => {
    const payments = [{ key: 0, payMode: 'CASH' as const, amount: '', reference: '' }];
    expect(toInput({ ...form, payments }, 1).payments).toEqual([]);
  });
});
