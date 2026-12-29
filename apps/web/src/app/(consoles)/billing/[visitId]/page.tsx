import { VisitBillingConsole } from '@/features/billing/visit-billing-console';

interface BillingVisitPageProps {
  readonly params: Promise<{ visitId: string }>;
}

export default async function BillingVisitPage({ params }: BillingVisitPageProps) {
  return <VisitBillingConsole visitId={(await params).visitId} />;
}
