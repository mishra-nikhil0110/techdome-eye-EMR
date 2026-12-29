import type { Overview, StageSummary } from '@eye-emr/shared';

const TITLES: Readonly<Record<StageSummary['stage'], string>> = {
  OPTOM: 'Optometrist',
  DOCTOR: 'Doctor',
  COUNSELOR: 'Counselor',
  BILLING: 'Billing',
  DONE: 'Done',
};

export function StageCards({ summaries }: Readonly<Pick<Overview, 'summaries'>>) {
  return (
    <div className="mt-8 grid grid-cols-2 gap-5">
      {summaries.map(({ stage, lines }) => (
        <section key={stage} className="rounded-lg border border-line bg-surface p-5">
          <h2 className="mb-3 text-lg font-semibold">{TITLES[stage]}</h2>
          {lines.length === 0 ? (
            <p className="text-muted">Nothing recorded yet.</p>
          ) : (
            <ul className="space-y-1.5">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
