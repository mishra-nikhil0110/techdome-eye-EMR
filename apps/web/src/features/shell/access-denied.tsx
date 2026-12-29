import type { Role } from '@eye-emr/shared';
import Link from 'next/link';
import { homePathFor, roleLabel } from './navigation';

export function AccessDenied({ role }: Readonly<{ role: Role }>) {
  return (
    <section>
      <h1 className="text-2xl font-semibold">This console belongs to another role</h1>
      <p className="mt-2 text-muted">You are signed in as {roleLabel(role)}.</p>
      <Link
        href={homePathFor(role)}
        className="mt-5 inline-block font-medium text-accent underline"
      >
        Go to your console
      </Link>
    </section>
  );
}
