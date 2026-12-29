import { DashboardLists, DashboardTiles } from '@/features/counselling/dashboard';
import { Worklist } from '@/features/queue/worklist';

export default function CounselorPage() {
  return (
    <Worklist
      title="Counselling"
      basePath="/counselor"
      intro={<DashboardTiles />}
      groups={[{ stage: 'COUNSELOR', label: 'Waiting for you', emptyText: 'Nobody is waiting.' }]}
    >
      <DashboardLists />
    </Worklist>
  );
}
