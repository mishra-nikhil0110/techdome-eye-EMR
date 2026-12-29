import { Worklist } from '@/features/queue/worklist';

export default function OptometristPage() {
  return (
    <Worklist
      title="Optometrist"
      basePath="/optometrist"
      groups={[
        { stage: 'OPTOM', label: 'Waiting for you', emptyText: 'Nobody is waiting.' },
        {
          stage: 'DOCTOR',
          label: 'With the doctor, still editable',
          emptyText: 'Nobody is with the doctor.',
        },
      ]}
    />
  );
}
