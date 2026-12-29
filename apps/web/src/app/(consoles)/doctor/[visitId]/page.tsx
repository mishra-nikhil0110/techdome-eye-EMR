import { DoctorConsole } from '@/features/doctor/doctor-console';

interface DoctorVisitPageProps {
  readonly params: Promise<{ visitId: string }>;
}

export default async function DoctorVisitPage({ params }: DoctorVisitPageProps) {
  return <DoctorConsole visitId={(await params).visitId} />;
}
