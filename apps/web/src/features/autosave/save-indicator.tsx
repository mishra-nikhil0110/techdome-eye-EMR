'use client';

import { formatTime } from '@/lib/format';
import type { SaveStatus } from './auto-saver';
import { useSaveCenter } from './save-center';

export function SaveIndicator() {
  const statuses = [...useSaveCenter().statuses.values()];
  const failure = statuses.find((status) => status.state === 'failed');
  if (failure) {
    return (
      <p role="alert" className="text-sm font-medium text-allergy">
        Not saved: {failure.message}{' '}
        <button
          type="button"
          className="underline"
          onClick={() => {
            window.location.reload();
          }}
        >
          Reload
        </button>
      </p>
    );
  }
  return (
    <p role="status" className="text-sm text-muted">
      {describe(statuses)}
    </p>
  );
}

function describe(statuses: readonly SaveStatus[]): string {
  if (statuses.some((status) => status.state === 'offline')) {
    return 'Offline. Will retry.';
  }
  if (statuses.some((status) => status.state === 'saving')) {
    return 'Saving...';
  }
  const times = statuses.flatMap((status) =>
    status.state === 'saved' ? [status.at.getTime()] : [],
  );
  return times.length > 0
    ? `Saved ${formatTime(new Date(Math.max(...times)).toISOString())}`
    : 'Changes save automatically';
}
