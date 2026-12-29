const COLOURS: Readonly<Record<string, string>> = {
  RE: 'text-right-eye',
  LE: 'text-left-eye',
};

export function EyeTag({ eye }: Readonly<{ eye: string | null }>) {
  return eye ? <span className={`font-semibold ${COLOURS[eye] ?? 'text-ink'}`}>{eye}</span> : null;
}
