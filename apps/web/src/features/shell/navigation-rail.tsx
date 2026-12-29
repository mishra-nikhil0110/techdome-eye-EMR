'use client';

import type { SessionUser } from '@eye-emr/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut } from '@/features/session/session-api';
import { findSection, navigationFor, roleLabel } from './navigation';

interface NavigationRailProps {
  readonly user: SessionUser;
  readonly pathname: string;
}

export function NavigationRail({ user, pathname }: NavigationRailProps) {
  const current = findSection(pathname);
  return (
    <header className="sticky top-0 flex h-screen flex-col bg-accent px-3 py-6 text-white print:hidden">
      <p className="px-3 leading-tight font-semibold">Techdome Eye EMR</p>
      <nav aria-label="Consoles" className="mt-8 flex flex-col gap-1">
        {navigationFor(user.role).map((item) => (
          <Link
            key={item.path}
            href={item.path}
            aria-current={item === current ? 'page' : undefined}
            className="flex min-h-10 items-center rounded-md px-3 text-white/85 hover:bg-white/10 aria-[current=page]:bg-white aria-[current=page]:font-medium aria-[current=page]:text-accent"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto px-3">
        <p className="font-medium">{user.displayName}</p>
        <p className="text-sm text-white/80">{roleLabel(user.role)}</p>
        <SignOutButton />
      </div>
    </header>
  );
}

function SignOutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const logout = useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      queryClient.clear();
      router.replace('/login');
    },
  });
  return (
    <>
      <button
        type="button"
        disabled={logout.isPending}
        onClick={() => {
          logout.mutate();
        }}
        className="mt-3 min-h-9 text-sm underline underline-offset-4"
      >
        Sign out
      </button>
      {logout.isError && <p role="alert">Could not sign out. Try again.</p>}
    </>
  );
}
