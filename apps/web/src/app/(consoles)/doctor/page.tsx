import { Worklist } from '@/features/queue/worklist';
import { VisitFinder } from '@/features/patient/visit-finder';

export default function DoctorPage() {
  return (
    <Worklist
      title="Doctor"
      basePath="/doctor"
      intro={<VisitFinder basePath="/doctor" />}
      groups={[
        { stage: 'DOCTOR', label: 'Waiting for you', emptyText: 'Nobody is waiting.' },
        { stage: 'OPTOM', label: 'With the optometrist', emptyText: 'Nobody.' },
        { stage: 'COUNSELOR', label: 'Signed, with the counselor', emptyText: 'Nobody.' },
        { stage: 'BILLING', label: 'Signed, at billing', emptyText: 'Nobody.' },
        { stage: 'DONE', label: 'Finished today', emptyText: 'Nobody yet.' },
      ]}
    />
  );
}
