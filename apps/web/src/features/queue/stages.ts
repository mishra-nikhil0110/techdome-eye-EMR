import type { QueueStage } from '@eye-emr/shared';

export const STAGE_LABELS: Readonly<Record<QueueStage, string>> = {
  OPTOM: 'Optometrist',
  DOCTOR: 'Doctor',
  COUNSELOR: 'Counselor',
  BILLING: 'Billing',
  DONE: 'Done',
};
