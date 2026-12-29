import { formatTime } from '@/lib/format';
import type { JourneyStep } from './journey';

const BAR: Readonly<Record<JourneyStep['state'], string>> = {
  done: 'bg-success',
  current: 'bg-accent',
  waiting: 'bg-line',
};

function describeTime({ state, startedAt, endedAt }: JourneyStep): string {
  if (!startedAt) {
    return 'Not reached';
  }
  if (state === 'current') {
    return `Since ${formatTime(startedAt)}`;
  }
  return endedAt ? `${formatTime(startedAt)} to ${formatTime(endedAt)}` : formatTime(startedAt);
}

export function JourneyTrack({ steps }: Readonly<{ steps: readonly JourneyStep[] }>) {
  return (
    <ol className="grid grid-cols-5 gap-1.5">
      {steps.map((step) => (
        <li key={step.label} aria-current={step.state === 'current' ? 'step' : undefined}>
          <div className={`h-1.5 rounded-full ${BAR[step.state]}`} />
          <p className={`mt-3 font-semibold ${step.state === 'waiting' ? 'text-muted' : ''}`}>
            {step.label}
          </p>
          <p className="text-sm text-muted">{describeTime(step)}</p>
          {step.by && <p className="text-sm text-muted">{step.by}</p>}
        </li>
      ))}
    </ol>
  );
}
