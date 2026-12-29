import { allocateAdvance, findPaymentProblem, formatPaise, priceLine } from './money';

const mics = { ratePaise: 4_800_000, quantity: 1, maxDiscountBps: 1000 };

describe('money rules', () => {
  it('applies a discount within the limit', () => {
    expect(priceLine({ ...mics, discountBps: 1000 })).toEqual({
      discountPaise: 480_000,
      netPaise: 4_320_000,
      needsApproval: false,
    });
  });

  it('needs approval above the limit', () => {
    expect(priceLine({ ...mics, discountBps: 1500 }).needsApproval).toBe(true);
  });

  it('uses the advance only up to the bill amount', () => {
    const receipts = [{ id: 'a', availablePaise: 1_000_000 }];
    expect(allocateAdvance(receipts, 300_000)).toEqual([{ receiptId: 'a', amountPaise: 300_000 }]);
  });

  it('uses receipts in order and skips empty ones', () => {
    const receipts = [
      { id: 'a', availablePaise: 100 },
      { id: 'b', availablePaise: 0 },
      { id: 'c', availablePaise: 500 },
    ];
    expect(allocateAdvance(receipts, 300)).toEqual([
      { receiptId: 'a', amountPaise: 100 },
      { receiptId: 'c', amountPaise: 200 },
    ]);
  });

  it('requires payments to equal the payable amount', () => {
    const cash = { payMode: 'CASH', amountPaise: 2_000_000 } as const;
    const upi = (amountPaise: number) => ({ payMode: 'UPI', amountPaise }) as const;
    expect(findPaymentProblem([cash, upi(1_600_000)], 3_620_000)).toBe('SUM_MISMATCH');
    expect(findPaymentProblem([cash, upi(1_620_000)], 3_620_000)).toBeUndefined();
    expect(findPaymentProblem([], 0)).toBeUndefined();
  });

  it('allows one card row', () => {
    const card = { payMode: 'CARD', amountPaise: 100 } as const;
    expect(findPaymentProblem([card, card], 200)).toBe('MULTIPLE_CARD_ROWS');
  });

  it('formats rupees the Indian way', () => {
    expect(formatPaise(12_345_600)).toBe('₹1,23,456');
  });
});
