'use client';

import type { NamedItem } from '@eye-emr/shared';
import { useId } from 'react';
import type { MasterSearcher } from '@/features/masters/master-api';
import { useTypeAhead } from './use-type-ahead';

interface TypeAheadProps<T extends NamedItem> {
  readonly label: string;
  readonly searchKey: string;
  readonly search: MasterSearcher<T>;
  readonly onPick: (item: T) => void;
  readonly onAddNew?: (name: string) => void;
  readonly placeholder?: string;
  readonly autoFocus?: boolean;
  readonly describe?: (item: T) => string;
}

export function TypeAhead<T extends NamedItem>(props: Readonly<TypeAheadProps<T>>) {
  const { label, placeholder, autoFocus, describe, ...options } = props;
  const id = useId();
  const list = useTypeAhead(options);
  const hasActiveItem = list.isOpen && (list.items.length > 0 || Boolean(list.newName));
  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      <input
        id={id}
        role="combobox"
        aria-expanded={list.isOpen}
        aria-controls={`${id}-list`}
        aria-activedescendant={hasActiveItem ? `${id}-${String(list.highlighted)}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={list.text}
        className="min-h-10 w-full rounded-md border border-control bg-surface px-3"
        onChange={(event) => {
          list.change(event.target.value);
        }}
        onFocus={() => {
          list.setIsOpen(true);
        }}
        onBlur={() => {
          list.setIsOpen(false);
        }}
        onKeyDown={list.handleKey}
      />
      {list.isOpen && (
        <Suggestions
          id={id}
          items={list.items}
          highlighted={list.highlighted}
          emptyText={list.emptyText}
          onPick={list.pick}
          newName={list.newName}
          onAddNew={list.addNew}
          {...(describe && { describe })}
        />
      )}
    </div>
  );
}

interface SuggestionsProps<T extends NamedItem> {
  readonly id: string;
  readonly items: readonly T[];
  readonly highlighted: number;
  readonly emptyText: string | undefined;
  readonly onPick: (item: T) => void;
  readonly newName: string | undefined;
  readonly onAddNew: () => void;
  readonly describe?: (item: T) => string;
}

function Suggestions<T extends NamedItem>(props: SuggestionsProps<T>) {
  const { id, items, highlighted, emptyText: message, onPick, newName, onAddNew, describe } = props;
  if (items.length === 0 && !message) {
    return null;
  }
  return (
    <ul
      id={`${id}-list`}
      role="listbox"
      className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border border-control bg-surface py-1 shadow-lg"
    >
      {items.length === 0 && <li className="px-3 py-2 text-muted">{message}</li>}
      {items.map((item, index) => (
        <li
          key={item.id}
          id={`${id}-${String(index)}`}
          role="option"
          aria-selected={index === highlighted}
          className="flex min-h-9 cursor-pointer items-center justify-between gap-4 px-3 hover:bg-accent-soft aria-selected:bg-accent-soft"
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(item);
          }}
        >
          {item.name}
          {describe && <span className="text-sm text-muted">{describe(item)}</span>}
        </li>
      ))}
      {newName && (
        <li
          id={`${id}-${String(items.length)}`}
          role="option"
          aria-selected={highlighted === items.length}
          className="flex min-h-9 cursor-pointer items-center border-t border-line px-3 font-medium text-accent hover:bg-accent-soft aria-selected:bg-accent-soft"
          onMouseDown={(event) => {
            event.preventDefault();
            onAddNew();
          }}
        >
          + Add &quot;{newName}&quot; as new
        </li>
      )}
    </ul>
  );
}
