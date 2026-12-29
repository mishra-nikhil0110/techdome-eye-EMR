import { notFound } from 'next/navigation';
import { findSection } from '@/features/shell/navigation';

interface ConsolePageProps {
  readonly params: Promise<{ console: string }>;
}

export default async function ConsolePage({ params }: ConsolePageProps) {
  const section = findSection(`/${(await params).console}`);
  if (!section) {
    notFound();
  }
  return (
    <section>
      <h1 className="text-2xl font-semibold">{section.label}</h1>
      <p className="mt-2 text-muted">This console has not been built yet.</p>
    </section>
  );
}
