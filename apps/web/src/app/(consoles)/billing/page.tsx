import { BillingFinder } from '@/features/billing/billing-finder';
import { Worklist } from '@/features/queue/worklist';

export default function BillingPage() {
  return (
    <Worklist
      title="Billing"
      basePath="/billing"
      intro={<BillingFinder />}
      groups={[
        { stage: 'BILLING', label: 'Ready to bill', emptyText: 'Nobody is waiting to pay.' },
        { stage: 'DONE', label: 'Done today', emptyText: 'No visits are finished yet.' },
      ]}
    />
  );
}
