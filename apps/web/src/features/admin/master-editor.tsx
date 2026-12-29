'use client';

import { rankByName } from '@eye-emr/shared';
import type { NamedItem } from '@eye-emr/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { TextField } from '@/components/text-field';

interface MasterItem extends NamedItem {
  readonly isActive: boolean;
}

interface MasterEditorProps<T extends MasterItem> {
  readonly noun: string;
  readonly list: UseQueryResult<T[]>;
  readonly describe: (item: T) => string;
  readonly renderForm: (item: T | undefined, close: () => void) => ReactNode;
}

type Selection<T> = { readonly item?: T } | undefined;

export function MasterEditor<T extends MasterItem>(props: MasterEditorProps<T>) {
  const { noun, list, describe, renderForm } = props;
  const [filter, setFilter] = useState('');
  const [selection, setSelection] = useState<Selection<T>>();
  const close = () => {
    setSelection(undefined);
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(24rem,1fr)] items-start gap-8">
      <section className="space-y-4">
        <div className="grid grid-cols-[1fr_auto] items-end gap-4">
          <TextField
            label={`Find a ${noun}`}
            type="search"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
            }}
          />
          <Button
            className="min-h-10"
            onClick={() => {
              setSelection({});
            }}
          >
            Add {noun}
          </Button>
        </div>
        <ErrorNotice error={list.error} />
        <ItemList
          items={rankByName(list.data ?? [], filter)}
          selectedId={selection?.item?.id}
          describe={describe}
          onSelect={(item) => {
            setSelection({ item });
          }}
        />
      </section>
      {selection ? (
        <section className="sticky top-7 rounded-lg border border-line bg-surface p-5">
          <h2 className="mb-4 text-lg font-semibold">
            {selection.item ? `Edit ${selection.item.name}` : `New ${noun}`}
          </h2>
          <div key={selection.item?.id ?? 'new'}>{renderForm(selection.item, close)}</div>
        </section>
      ) : (
        <p className="pt-9 text-muted">Choose a {noun} to edit, or add a new one.</p>
      )}
    </div>
  );
}

interface ItemListProps<T extends MasterItem> {
  readonly items: readonly T[];
  readonly selectedId: string | undefined;
  readonly describe: (item: T) => string;
  readonly onSelect: (item: T) => void;
}

function ItemList<T extends MasterItem>(props: ItemListProps<T>) {
  const { items, selectedId, describe, onSelect } = props;
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            aria-pressed={item.id === selectedId}
            className="flex min-h-12 w-full items-center justify-between gap-4 px-4 py-2 text-left hover:bg-accent-soft aria-pressed:bg-accent-soft"
            onClick={() => {
              onSelect(item);
            }}
          >
            <span>
              <span className={`font-medium ${item.isActive ? '' : 'text-muted'}`}>
                {item.name}
              </span>
              <span className="block text-sm text-muted">{describe(item)}</span>
            </span>
            {!item.isActive && <span className="text-sm text-muted">Inactive</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
