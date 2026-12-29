import { OptometristConsole } from '@/features/optometry/optometrist-console';

interface OptometristVisitPageProps {
  readonly params: Promise<{ visitId: string }>;
}

export default async function OptometristVisitPage({ params }: OptometristVisitPageProps) {
  return <OptometristConsole visitId={(await params).visitId} />;
}
