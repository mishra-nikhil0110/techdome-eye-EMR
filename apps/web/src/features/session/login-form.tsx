'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { homePathFor } from '@/features/shell/navigation';
import { ApiRequestError } from '@/lib/api-client';
import { SESSION_KEY, signIn } from './session-api';

const readText = (form: FormData, name: string): string => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};

export function LoginForm() {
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
  const fields = login.error instanceof ApiRequestError ? login.error.fields : {};
  const hasFieldErrors = Object.keys(fields).length > 0;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ username: readText(form, 'username'), password: readText(form, 'password') });
  };

  return (
    <form onSubmit={submit} noValidate className="mt-8 max-w-sm space-y-5">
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
      {login.error && !hasFieldErrors && (
        <p role="alert" className="rounded-md bg-allergy-soft px-3 py-2 text-allergy">
          {login.error.message}
        </p>
      )}
      <Button type="submit" disabled={login.isPending} className="min-h-10 w-full">
        {login.isPending ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
  );
}
