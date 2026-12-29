import type { SessionUser } from '@eye-emr/shared';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
export const SESSION_REPOSITORY = Symbol('SESSION_REPOSITORY');

export interface UserCredentials {
  readonly user: SessionUser;
  readonly passwordHash: string;
}

export interface NewSession {
  readonly tokenHash: string;
  readonly userId: string;
  readonly expiresAt: Date;
}

export interface UserRepository {
  findCredentials(username: string): Promise<UserCredentials | undefined>;
}

export interface SessionRepository {
  create(session: NewSession): Promise<void>;
  findUser(tokenHash: string, now: Date): Promise<SessionUser | undefined>;
  delete(tokenHash: string): Promise<void>;
  deleteExpired(now: Date): Promise<void>;
}
