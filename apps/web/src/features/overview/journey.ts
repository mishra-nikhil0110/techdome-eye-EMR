import { QUEUE_STAGES } from '@eye-emr/shared';
import type { Overview } from '@eye-emr/shared';
import { STAGE_LABELS } from '@/features/queue/stages';

export interface JourneyStep {
  readonly label: string;
  readonly state: 'done' | 'current' | 'waiting';
  readonly startedAt?: string;
  readonly endedAt?: string;
  readonly by?: string;
}

export function toJourney({ journey, visit, registeredAt, registeredBy }: Overview): JourneyStep[] {
  const registration: JourneyStep = {
    label: 'Registration',
    state: 'done',
    startedAt: registeredAt,
    by: registeredBy,
  };
  const steps = QUEUE_STAGES.filter((stage) => stage !== 'DONE').map((stage): JourneyStep => {
    const label = STAGE_LABELS[stage];
    const position = journey.findLastIndex((event) => event.stage === stage);
    const event = journey[position];
    if (!event) {
      return { label, state: 'waiting' };
    }
    const next = journey[position + 1];
    return {
      label,
      state: visit.stage === stage ? 'current' : 'done',
      startedAt: event.enteredAt,
      ...(next && { endedAt: next.enteredAt, by: next.enteredBy }),
    };
  });
  return [registration, ...steps];
}
