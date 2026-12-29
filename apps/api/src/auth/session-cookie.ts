import type { CookieOptions, Request, Response } from 'express';
import type { Env } from '../config/env';
import type { StartedSession } from './auth.service';

const COOKIE_NAME = 'eye_emr_session';

export function readSessionToken(request: Request): string | undefined {
  const pairs = request.headers.cookie?.split(';') ?? [];
  const prefix = `${COOKIE_NAME}=`;
  const pair = pairs.map((entry) => entry.trim()).find((entry) => entry.startsWith(prefix));
  return pair?.slice(prefix.length);
}

export function writeSessionCookie(response: Response, session: StartedSession, env: Env): void {
  response.cookie(COOKIE_NAME, session.token, {
    ...cookieOptions(env),
    expires: session.expiresAt,
  });
}

export function clearSessionCookie(response: Response, env: Env): void {
  response.clearCookie(COOKIE_NAME, cookieOptions(env));
}

const cookieOptions = (env: Env): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/api',
});
