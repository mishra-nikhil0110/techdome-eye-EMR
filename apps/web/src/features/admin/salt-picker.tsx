'use client';

import type { NamedItem } from '@eye-emr/shared';
import { ErrorNotice } from '@/components/error-notice';
import { TypeAhead } from '@/components/type-ahead';
import { searchSalts } from '@/features/masters/master-api';
import { useCreateSalt } from './admin-api';

interface SaltPickerProps {
  readonly salts: readonly NamedItem[];
  readonly onChange: (salts: readonly NamedItem[]) => void;
}

export function SaltPicker({ salts, onChange }: SaltPickerProps) {
  const createSalt = useCreateSalt();
  const add = (salt: NamedItem) => {
    if (!salts.some((item) => item.id === salt.id)) {
      onChange([...salts, salt]);
    }
  };
  return (
    <div className="space-y-2">
      <TypeAhead
        label="Salts"
        searchKey="salts"
        search={searchSalts}
        placeholder="Type to add a salt"
        onPick={add}
        onAddNew={(name) => {
          createSalt.mutate(name, { onSuccess: add });
        }}
      />
      <ErrorNotice error={createSalt.error} />
      <ul className="flex flex-wrap gap-2">
        {salts.map((salt) => (
          <li
            key={salt.id}
            className="flex min-h-9 items-center gap-3 rounded-md bg-accent-soft px-3"
          >
            {salt.name}
            <button
              type="button"
              aria-label={`Remove ${salt.name}`}
              className="min-h-9 text-sm text-muted underline"
              onClick={() => {
                onChange(salts.filter((item) => item.id !== salt.id));
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
