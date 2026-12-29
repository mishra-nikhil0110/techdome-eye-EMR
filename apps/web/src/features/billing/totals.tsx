import { formatPaise } from '@eye-emr/shared';
import type { Bill } from '@eye-emr/shared';

type TotalsProps = Pick<Bill, 'netPaise' | 'adjustedPaise' | 'payablePaise'>;

export function Totals({ netPaise, adjustedPaise, payablePaise }: Readonly<TotalsProps>) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-2">
      <dt>Net bill</dt>
      <dd className="text-right">{formatPaise(netPaise)}</dd>
      <dt>Advance adjusted</dt>
      <dd className="text-right">{formatPaise(adjustedPaise)}</dd>
      <dt className="border-t border-ink pt-2 text-lg font-semibold">Payable</dt>
      <dd className="border-t border-ink pt-2 text-right text-lg font-semibold">
        {formatPaise(payablePaise)}
      </dd>
    </dl>
  );
}
