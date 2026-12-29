import { Inject, Injectable } from '@nestjs/common';
import type { Doctor } from '@eye-emr/shared';
import { and, asc, eq } from 'drizzle-orm';
import { DatabaseContext } from '../database/database-context';
import { users } from '../database/schema';
import type { StaffRepository } from './staff.repository';

@Injectable()
export class DrizzleStaffRepository implements StaffRepository {
  constructor(@Inject(DatabaseContext) private readonly database: DatabaseContext) {}

  listDoctors(): Promise<Doctor[]> {
    return this.database.executor
      .select({ id: users.id, displayName: users.displayName })
      .from(users)
      .where(and(eq(users.role, 'DOCTOR'), eq(users.isActive, true)))
      .orderBy(asc(users.displayName));
  }
}
