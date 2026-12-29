interface Named {
  readonly name: string;
}

export function rankByName<T extends Named>(items: readonly T[], query: string): readonly T[] {
  const needle = query.trim().toLowerCase();
  const matches = items.filter((item) => item.name.toLowerCase().includes(needle));
  const byName = matches.toSorted((left, right) => left.name.localeCompare(right.name));
  const isPrefix = (item: T) => item.name.toLowerCase().startsWith(needle);
  return [...byName.filter(isPrefix), ...byName.filter((item) => !isPrefix(item))];
}
