import { CounselorConsole } from '@/features/counselling/counselor-console';

interface CounselorVisitPageProps {
  readonly params: Promise<{ visitId: string }>;
}

export default async function CounselorVisitPage({ params }: CounselorVisitPageProps) {
  return <CounselorConsole visitId={(await params).visitId} />;
}
