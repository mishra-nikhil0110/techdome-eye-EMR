import { priceLine, sumPaise } from '@eye-emr/shared';
import type { Bill, BillLine, ServiceItem } from '@eye-emr/shared';
import type { LineRecord } from './bill.repository';

type BedCategory = Bill['bedCategory'];
type LineChoice = Pick<BillLine, 'eye' | 'quantity' | 'discountBps'>;

export const newLine = (
  service: ServiceItem,
  bedCategory: BedCategory,
  choice: LineChoice,
): LineRecord => ({
  ...choice,
  serviceId: service.id,
  serviceCode: service.code,
  serviceName: service.name,
  ratePaise: service.ratesPaise[bedCategory],
  maxDiscountBps: service.maxDiscountBps,
  sourceOrderId: null,
  sourceBookingId: null,
});

export const toBillLine = (record: LineRecord): BillLine => {
  const { sourceOrderId, sourceBookingId, ...line } = record;
  const { netPaise, needsApproval } = priceLine(record);
  const orderSource = sourceOrderId ? 'ORDER' : null;
  return { ...line, netPaise, needsApproval, source: sourceBookingId ? 'PACKAGE' : orderSource };
};

export const netOf = (lines: readonly LineRecord[]): number =>
  sumPaise(lines.map((line) => priceLine(line).netPaise));

export const mergeLine = (
  lines: readonly LineRecord[],
  added: LineRecord,
  pulled: Partial<LineRecord>,
): readonly LineRecord[] =>
  lines.some((line) => line.serviceId === added.serviceId)
    ? lines.map((line) => (line.serviceId === added.serviceId ? { ...line, ...pulled } : line))
    : [...lines, { ...added, ...pulled }];
