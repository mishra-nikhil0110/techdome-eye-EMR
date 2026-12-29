import { Global, Inject, Module } from '@nestjs/common';
import type { OnApplicationShutdown } from '@nestjs/common';
import { ENV } from '../config/env';
import type { Env } from '../config/env';
import { connectDatabase, DATABASE } from './database';
import type { DatabaseConnection } from './database';
import { DatabaseContext } from './database-context';
import { UNIT_OF_WORK } from './unit-of-work';

const DATABASE_CONNECTION = Symbol('DATABASE_CONNECTION');

@Global()
@Module({
  providers: [
    {
      provide: DATABASE_CONNECTION,
      inject: [ENV],
      useFactory: (env: Env) => connectDatabase(env.DATABASE_URL),
    },
    {
      provide: DATABASE,
      inject: [DATABASE_CONNECTION],
      useFactory: (connection: DatabaseConnection) => connection.db,
    },
    DatabaseContext,
    { provide: UNIT_OF_WORK, useExisting: DatabaseContext },
  ],
  exports: [DATABASE, DatabaseContext, UNIT_OF_WORK],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE_CONNECTION) private readonly connection: DatabaseConnection) {}

  async onApplicationShutdown(): Promise<void> {
    await this.connection.close();
  }
}
