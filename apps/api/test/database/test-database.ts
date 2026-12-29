import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { connectDatabase } from '../../src/database/database';
import type { DatabaseConnection } from '../../src/database/database';
import { runMigrations } from '../../src/database/run-migrations';

export interface TestDatabase extends DatabaseConnection {
  readonly url: string;
}

export async function createTestDatabase(): Promise<TestDatabase> {
  const adminUrl = process.env.TEST_DATABASE_URL;
  if (!adminUrl) {
    throw new Error('Set TEST_DATABASE_URL to run the database tests');
  }
  const name = `eye_emr_test_${randomUUID().replaceAll('-', '')}`;
  await runAdminCommand(adminUrl, `create database ${name}`);
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  const connection = connectDatabase(url.toString());
  await runMigrations(connection.db);
  return {
    db: connection.db,
    url: url.toString(),
    close: async () => {
      await connection.close();
      await runAdminCommand(adminUrl, `drop database ${name}`);
    },
  };
}

async function runAdminCommand(url: string, command: string): Promise<void> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(command);
  } finally {
    await client.end();
  }
}
