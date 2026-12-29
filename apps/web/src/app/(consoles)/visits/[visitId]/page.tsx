import { VisitOverview } from '@/features/overview/visit-overview';

interface VisitPageProps {
  readonly params: Promise<{ visitId: string }>;
}

export default async function VisitPage({ params }: VisitPageProps) {
  return <VisitOverview visitId={(await params).visitId} />;
}
