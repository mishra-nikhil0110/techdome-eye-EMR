'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import type { SubmitEvent } from 'react';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { TextField } from '@/components/text-field';
import { homePathFor } from '@/features/shell/navigation';
import { fieldErrorsOf, readText } from '@/lib/form-data';
import { useHydrated } from '@/lib/use-hydrated';
import { SESSION_KEY, signIn } from './session-api';

export function LoginForm() {
  const isHydrated = useHydrated();
  const router = useRouter();
  const queryClient = useQueryClient();
  const login = useMutation({
    mutationFn: signIn,
    onSuccess: (user) => {
      queryClient.clear();
      queryClient.setQueryData(SESSION_KEY, user);
      router.replace(homePathFor(user.role));
    },
  });
  const fields = fieldErrorsOf(login.error);
  const hasFieldErrors = Object.keys(fields).length > 0;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ username: readText(form, 'username'), password: readText(form, 'password') });
  };

  return (
    <form method="post" onSubmit={submit} noValidate className="mt-8 max-w-sm space-y-5">
      <TextField
        label="Username"
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        error={fields.username}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        error={fields.password}
      />
      {!hasFieldErrors && <ErrorNotice error={login.error} />}
      <Button type="submit" disabled={!isHydrated || login.isPending} className="min-h-10 w-full">
        {login.isPending ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
  );
}
