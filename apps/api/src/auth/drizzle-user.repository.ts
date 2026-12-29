import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { DATABASE } from '../database/database';
import type { Database } from '../database/database';
import { users } from '../database/schema';
import type { UserCredentials, UserRepository } from './auth.repositories';

@Injectable()
export class DrizzleUserRepository implements UserRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async findCredentials(username: string): Promise<UserCredentials | undefined> {
    const [row] = await this.db
      .select()
      .from(users)
      .where(and(eq(users.username, username), eq(users.isActive, true)));
    return (
      row && {
        user: { id: row.id, displayName: row.displayName, role: row.role },
        passwordHash: row.passwordHash,
      }
    );
  }
}
