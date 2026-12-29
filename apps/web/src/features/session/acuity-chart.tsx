const ROWS = [
  { letters: 'E', size: 'text-[11rem]' },
  { letters: 'FP', size: 'text-[6.5rem]' },
  { letters: 'TOZ', size: 'text-[4rem]' },
  { letters: 'LPED', size: 'text-[2.5rem]' },
  { letters: 'PECFD', size: 'text-[1.5rem]' },
  { letters: 'EDFCZP', size: 'text-[0.9rem]' },
] as const;

export function AcuityChart() {
  return (
    <div
      aria-hidden="true"
      className="hidden flex-col items-center justify-center gap-5 bg-accent text-white select-none lg:flex"
    >
      {ROWS.map((row) => (
        <p
          key={row.letters}
          className={`${row.size} mr-[-0.4em] leading-none font-semibold tracking-[0.4em]`}
        >
          {row.letters}
        </p>
      ))}
    </div>
  );
}
