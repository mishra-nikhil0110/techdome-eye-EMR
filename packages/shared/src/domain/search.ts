interface Named {
  readonly name: string;
}

export const rankByName = <T extends Named>(items: readonly T[], query: string): readonly T[] =>
  rankByText(items, query, (item) => [item.name]);

export function rankByText<T extends Named>(
  items: readonly T[],
  query: string,
  textsOf: (item: T) => readonly string[],
): readonly T[] {
  const needle = query.trim().toLowerCase();
  const matchesBy = (test: (text: string) => boolean) => (item: T) =>
    textsOf(item).some((text) => test(text.toLowerCase()));
  const isPrefix = matchesBy((text) => text.startsWith(needle));
  const matches = items
    .filter(matchesBy((text) => text.includes(needle)))
    .toSorted((left, right) => left.name.localeCompare(right.name));
  return [...matches.filter(isPrefix), ...matches.filter((item) => !isPrefix(item))];
}
