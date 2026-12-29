import type { NamedItem } from '@eye-emr/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { MasterSearcher } from '@/features/masters/master-api';
import { TYPE_AHEAD_DELAY_MS, useDebouncedValue } from '@/lib/use-debounced-value';

interface TypeAheadOptions<T extends NamedItem> {
  readonly searchKey: string;
  readonly search: MasterSearcher<T>;
  readonly onPick: (item: T) => void;
  readonly onAddNew?: (name: string) => void;
}

export function useTypeAhead<T extends NamedItem>(options: TypeAheadOptions<T>) {
  const { searchKey, search, onPick, onAddNew } = options;
  const [text, setText] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const { items, isCurrent, emptyText } = useMasterSearch(searchKey, search, isOpen, text.trim());

  const newName = onAddNew && isCurrent ? findNewName(items, text) : undefined;

  const change = (next: string) => {
    setText(next);
    setHighlighted(0);
    setIsOpen(true);
  };
  const pick = (item: T) => {
    onPick(item);
    change('');
    setIsOpen(false);
  };
  const addNew = () => {
    if (newName) {
      onAddNew?.(newName);
      change('');
      setIsOpen(false);
    }
  };
  const pickHighlighted = () => {
    const item = items[highlighted];
    if (isOpen && isCurrent) {
      if (item) {
        pick(item);
      } else {
        addNew();
      }
    }
  };
  const move = (offset: number) => {
    setIsOpen(true);
    setHighlighted((current) =>
      Math.max(0, Math.min(current + offset, items.length - (newName ? 0 : 1))),
    );
  };
  const close = () => {
    setIsOpen(false);
  };
  return {
    text,
    items,
    isOpen,
    highlighted,
    emptyText,
    newName,
    addNew,
    change,
    pick,
    setIsOpen,
    handleKey: createKeyHandler({ move, pickHighlighted, close }),
  };
}

function findNewName(items: readonly NamedItem[], text: string): string | undefined {
  const name = text.trim();
  const isListed = items.some((item) => normalizeName(item.name) === normalizeName(name));
  return name && !isListed ? name : undefined;
}

const normalizeName = (name: string): string => name.replaceAll(/\s/g, '').toLowerCase();

function useMasterSearch<T extends NamedItem>(
  searchKey: string,
  search: MasterSearcher<T>,
  isEnabled: boolean,
  text: string,
) {
  const query = useDebouncedValue(text, TYPE_AHEAD_DELAY_MS);
  const results = useQuery({
    queryKey: ['master', searchKey, query],
    queryFn: ({ signal }) => search(query, signal),
    enabled: isEnabled,
    placeholderData: (previous) => previous,
  });
  const isCurrent = query === text && !results.isPlaceholderData;
  const noMatch = isCurrent && query ? 'No match in the master list' : undefined;
  return {
    items: results.data ?? [],
    isCurrent,
    emptyText: results.isError ? 'Search is not available. Try again.' : noMatch,
  };
}

interface KeyHandlers {
  readonly move: (offset: number) => void;
  readonly pickHighlighted: () => void;
  readonly close: () => void;
}

function createKeyHandler(keys: KeyHandlers): (event: KeyboardEvent) => void {
  const actions = toKeyActions(keys);
  return (event) => {
    const action = actions[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  };
}

const toKeyActions = (keys: KeyHandlers): Readonly<Record<string, () => void>> => ({
  ArrowDown: () => {
    keys.move(1);
  },
  ArrowUp: () => {
    keys.move(-1);
  },
  Enter: keys.pickHighlighted,
  Escape: keys.close,
});
