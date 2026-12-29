import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { LoginInput, SessionUser } from '@eye-emr/shared';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { SESSION_REPOSITORY, USER_REPOSITORY } from './auth.repositories';
import type { SessionRepository, UserRepository } from './auth.repositories';
import { UNMATCHABLE_HASH, verifyPassword } from './password';

const SESSION_LENGTH_MS = 12 * 60 * 60 * 1000;
const TOKEN_BYTES = 32;

export interface StartedSession {
  readonly user: SessionUser;
  readonly token: string;
  readonly expiresAt: Date;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async login({ username, password }: LoginInput): Promise<StartedSession> {
    const credentials = await this.users.findCredentials(username);
    const isMatch = await verifyPassword(password, credentials?.passwordHash ?? UNMATCHABLE_HASH);
    if (!credentials || !isMatch) {
      throw new AppError('UNAUTHENTICATED', 'The username or password is incorrect');
    }
    return this.startSession(credentials.user);
  }

  async authenticate(token: string): Promise<SessionUser> {
    const user = await this.sessions.findUser(hashToken(token), this.clock.now());
    if (!user) {
      throw new AppError('UNAUTHENTICATED', 'Sign in to continue');
    }
    return user;
  }

  async logout(token: string): Promise<void> {
    await this.sessions.delete(hashToken(token));
  }

  private async startSession(user: SessionUser): Promise<StartedSession> {
    const now = this.clock.now();
    const token = randomBytes(TOKEN_BYTES).toString('base64url');
    const expiresAt = new Date(now.getTime() + SESSION_LENGTH_MS);
    await this.sessions.deleteExpired(now);
    await this.sessions.create({ tokenHash: hashToken(token), userId: user.id, expiresAt });
    return { user, token, expiresAt };
  }
}

const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');
