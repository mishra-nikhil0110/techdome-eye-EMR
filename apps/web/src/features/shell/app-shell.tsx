'use client';

import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/button';
import { fetchSession, SESSION_KEY } from '@/features/session/session-api';
import { ApiRequestError } from '@/lib/api-client';
import { AccessDenied } from './access-denied';
import { canOpen } from './navigation';
import { NavigationRail } from './navigation-rail';

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const session = useQuery({ queryKey: SESSION_KEY, queryFn: fetchSession, staleTime: 60_000 });
  const { error } = session;
  const isSignedOut = error instanceof ApiRequestError && error.code === 'UNAUTHENTICATED';

  useEffect(() => {
    if (isSignedOut) {
      router.replace('/login');
    }
  }, [isSignedOut, router]);

  if (error && !isSignedOut) {
    return <ConnectionProblem message={error.message} onRetry={() => void session.refetch()} />;
  }
  if (!session.data || isSignedOut) {
    return <p className="p-10 text-muted">Opening your console...</p>;
  }
  const user = session.data;
  return (
    <div className="grid min-h-screen grid-cols-[11.5rem_1fr] print:block">
      <NavigationRail user={user} pathname={pathname} />
      <main className="min-w-0 px-8 py-7 print:p-0">
        {canOpen(user.role, pathname) ? children : <AccessDenied role={user.role} />}
      </main>
    </div>
  );
}

interface ConnectionProblemProps {
  readonly message: string;
  readonly onRetry: () => void;
}

function ConnectionProblem({ message, onRetry }: ConnectionProblemProps) {
  return (
    <main className="p-10">
      <p role="alert" className="mb-4">
        {message}
      </p>
      <Button onClick={onRetry}>Try again</Button>
    </main>
  );
}
