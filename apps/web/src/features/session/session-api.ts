import { sessionUserSchema } from '@eye-emr/shared';
import type { LoginInput, SessionUser } from '@eye-emr/shared';
import { requestJson, requestVoid } from '@/lib/api-client';

export const SESSION_KEY = ['session'] as const;

export const fetchSession = ({ signal }: { signal: AbortSignal }): Promise<SessionUser> =>
  requestJson('/auth/me', sessionUserSchema, { signal });

export const signIn = (input: LoginInput): Promise<SessionUser> =>
  requestJson('/auth/login', sessionUserSchema, { method: 'POST', body: input });

export const signOut = (): Promise<void> => requestVoid('/auth/logout', { method: 'POST' });
