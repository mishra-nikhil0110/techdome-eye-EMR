import { Inject, Injectable } from '@nestjs/common';
import type { SessionUser } from '@eye-emr/shared';
import { and, eq, gt, lte } from 'drizzle-orm';
import { DATABASE } from '../database/database';
import type { Database } from '../database/database';
import { sessions, users } from '../database/schema';
import type { NewSession, SessionRepository } from './auth.repositories';

@Injectable()
export class DrizzleSessionRepository implements SessionRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async create(session: NewSession): Promise<void> {
    await this.db.insert(sessions).values(session);
  }

  async findUser(tokenHash: string, now: Date): Promise<SessionUser | undefined> {
    const [user] = await this.db
      .select({ id: users.id, displayName: users.displayName, role: users.role })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          eq(sessions.tokenHash, tokenHash),
          gt(sessions.expiresAt, now),
          eq(users.isActive, true),
        ),
      );
    return user;
  }

  async delete(tokenHash: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }

  async deleteExpired(now: Date): Promise<void> {
    await this.db.delete(sessions).where(lte(sessions.expiresAt, now));
  }
}
