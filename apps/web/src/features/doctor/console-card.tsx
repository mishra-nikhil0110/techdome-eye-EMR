import type { ReactNode } from 'react';

export function ConsoleCard({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="space-y-4 rounded-lg border border-line bg-surface p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
