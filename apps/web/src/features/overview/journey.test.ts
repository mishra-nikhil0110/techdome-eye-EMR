import type { Overview } from '@eye-emr/shared';
import { toJourney } from './journey';

const overview = {
  visit: { stage: 'DOCTOR' },
  registeredAt: '2026-12-04T04:00:00.000Z',
  registeredBy: 'Ravi',
  summaries: [],
  journey: [
    { stage: 'OPTOM', enteredAt: '2026-12-04T04:00:00.000Z', enteredBy: 'Ravi' },
    { stage: 'DOCTOR', enteredAt: '2026-12-04T04:20:00.000Z', enteredBy: 'Meena' },
  ],
} as unknown as Overview;

it('credits a stage to the person who completed it', () => {
  const steps = toJourney(overview);
  expect(steps.map((step) => step.state)).toEqual([
    'done',
    'done',
    'current',
    'waiting',
    'waiting',
  ]);
  expect(steps[1]).toMatchObject({ by: 'Meena', endedAt: '2026-12-04T04:20:00.000Z' });
  expect(steps[2]?.by).toBeUndefined();
});
