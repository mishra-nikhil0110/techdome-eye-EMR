import { Inject, Injectable } from '@nestjs/common';
import { DatabaseContext } from '../database/database-context';
import { auditLogs } from '../database/schema';
import type { AuditEntry, AuditRepository } from './audit.repository';

@Injectable()
export class DrizzleAuditRepository implements AuditRepository {
  constructor(@Inject(DatabaseContext) private readonly database: DatabaseContext) {}

  async record(entry: AuditEntry): Promise<void> {
    await this.database.executor.insert(auditLogs).values(entry);
  }
}
