import { PrescriptionSheet } from '@/features/prescription/prescription-sheet';

interface PrescriptionPageProps {
  readonly params: Promise<{ visitId: string }>;
}

export default async function PrescriptionPage({ params }: PrescriptionPageProps) {
  return <PrescriptionSheet visitId={(await params).visitId} />;
}
