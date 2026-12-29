import { AsyncLocalStorage } from 'node:async_hooks';
import { Inject, Injectable } from '@nestjs/common';
import type { NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import { DATABASE } from './database';
import type { Database } from './database';
import type * as schema from './schema';
import type { UnitOfWork } from './unit-of-work';

export type QueryExecutor = PgDatabase<NodePgQueryResultHKT, typeof schema>;

@Injectable()
export class DatabaseContext implements UnitOfWork {
  private readonly transactions = new AsyncLocalStorage<QueryExecutor>();

  constructor(@Inject(DATABASE) private readonly db: Database) {}

  get executor(): QueryExecutor {
    return this.transactions.getStore() ?? this.db;
  }

  run<T>(work: () => Promise<T>): Promise<T> {
    if (this.transactions.getStore()) {
      return work();
    }
    return this.db.transaction((transaction) => this.transactions.run(transaction, work));
  }
}
