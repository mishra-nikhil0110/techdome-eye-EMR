import { formatPaise } from '@eye-emr/shared';
import type { Bill } from '@eye-emr/shared';
import { EyeTag } from '@/components/eye-tag';
import { formatPercent } from '@/components/percent-field';
import { ConsoleCard } from '@/features/doctor/console-card';
import { formatDate, formatTime } from '@/lib/format';
import { PAY_MODE_LABELS } from './labels';
import { Totals } from './totals';

export function SavedBill({ bill }: Readonly<{ bill: Bill }>) {
  return (
    <ConsoleCard title={bill.number ?? 'Bill'}>
      {bill.savedAt && (
        <p className="text-muted">
          Saved {formatDate(bill.savedAt)}, {formatTime(bill.savedAt)}. A saved bill cannot be
          changed.
        </p>
      )}
      <table className="w-full text-left">
        <thead className="text-sm text-muted">
          <tr>
            <th className="pb-2 font-medium">Service</th>
            <th className="pb-2 text-right font-medium">Rate</th>
            <th className="pb-2 text-right font-medium">Qty</th>
            <th className="pb-2 text-right font-medium">Discount</th>
            <th className="pb-2 text-right font-medium">Net</th>
          </tr>
        </thead>
        <tbody>
          {bill.lines.map((line) => (
            <tr key={line.serviceId} className="border-t border-line">
              <td className="py-3 font-medium">
                {line.serviceName} <EyeTag eye={line.eye} />
              </td>
              <td className="py-3 text-right">{formatPaise(line.ratePaise)}</td>
              <td className="py-3 text-right">{line.quantity}</td>
              <td className="py-3 text-right">{formatPercent(line.discountBps)}</td>
              <td className="py-3 text-right font-medium">{formatPaise(line.netPaise)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Totals {...bill} />
      {bill.payments.map((payment) => (
        <p
          key={`${payment.payMode}-${String(payment.amountPaise)}`}
          className="flex justify-between"
        >
          <span>
            {PAY_MODE_LABELS[payment.payMode]}{' '}
            <span className="text-muted">{payment.reference}</span>
          </span>
          <span>{formatPaise(payment.amountPaise)}</span>
        </p>
      ))}
    </ConsoleCard>
  );
}
