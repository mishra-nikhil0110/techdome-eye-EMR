import { Worklist } from '@/features/queue/worklist';
import { VisitFinder } from '@/features/patient/visit-finder';

export default function BillingPage() {
  return (
    <Worklist
      title="Billing"
      basePath="/billing"
      intro={<VisitFinder basePath="/billing" />}
      groups={[
        { stage: 'BILLING', label: 'Ready to bill', emptyText: 'Nobody is waiting to pay.' },
        { stage: 'DONE', label: 'Done today', emptyText: 'No visits are finished yet.' },
      ]}
    />
  );
}
