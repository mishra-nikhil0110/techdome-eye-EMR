import { Inject, Injectable } from '@nestjs/common';
import type { ClinicalItem, NamedItem } from '@eye-emr/shared';
import { eq } from 'drizzle-orm';
import { DatabaseContext } from '../database/database-context';
import { complaints, historyConditions, salts } from '../database/schema';
import type { HistoryCondition, MasterRepository } from './master.repository';

@Injectable()
export class DrizzleMasterRepository implements MasterRepository {
  constructor(@Inject(DatabaseContext) private readonly database: DatabaseContext) {}

  listComplaints(): Promise<ClinicalItem[]> {
    return this.database.executor
      .select({
        id: complaints.id,
        name: complaints.name,
        eyeRelated: complaints.eyeRelated,
        isDefault: complaints.isDefault,
      })
      .from(complaints)
      .where(eq(complaints.isActive, true));
  }

  listSalts(): Promise<NamedItem[]> {
    return this.database.executor.select({ id: salts.id, name: salts.name }).from(salts);
  }

  listHistoryConditions(): Promise<HistoryCondition[]> {
    return this.database.executor.select().from(historyConditions);
  }
}
