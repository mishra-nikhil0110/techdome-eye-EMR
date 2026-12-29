import type { ReactNode } from 'react';

interface Entry {
  readonly id: string;
  readonly content: ReactNode;
  readonly name: string;
}

interface EntryListProps {
  readonly entries: readonly Entry[];
  readonly emptyText: string;
  readonly onRemove: (id: string) => void;
}

export function EntryList({ entries, emptyText, onRemove }: EntryListProps) {
  if (entries.length === 0) {
    return <p className="text-muted">{emptyText}</p>;
  }
  return (
    <ul className="divide-y divide-line rounded-md border border-line bg-surface">
      {entries.map((entry) => (
        <li key={entry.id} className="flex min-h-11 items-center justify-between gap-4 px-4 py-2">
          <div>{entry.content}</div>
          <button
            type="button"
            aria-label={`Remove ${entry.name}`}
            className="min-h-9 text-sm text-muted underline underline-offset-4 hover:text-allergy"
            onClick={() => {
              onRemove(entry.id);
            }}
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}
