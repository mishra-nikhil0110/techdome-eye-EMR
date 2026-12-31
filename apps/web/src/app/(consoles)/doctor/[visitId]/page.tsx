import { DoctorConsole } from '@/features/doctor/doctor-console';

interface DoctorVisitPageProps {
  readonly params: Promise<{ visitId: string }>;
}

export default async function DoctorVisitPage({ params }: DoctorVisitPageProps) {
  const { visitId } = await params;
  return <DoctorConsole key={visitId} visitId={visitId} />;
}
