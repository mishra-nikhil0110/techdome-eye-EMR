import { hospitalDate } from '@eye-emr/shared';
import type { QueueEntry } from '@eye-emr/shared';
import { formatDate } from '@/lib/format';

interface CarriedOverProps {
  readonly entry: QueueEntry;
  readonly asOf: string;
}

export function CarriedOver({ entry, asOf }: CarriedOverProps) {
  if (entry.visitDate === hospitalDate(new Date(asOf))) {
    return null;
  }
  return (
    <span className="block text-sm font-medium text-accent">
      From {formatDate(entry.visitDate)}
    </span>
  );
}
