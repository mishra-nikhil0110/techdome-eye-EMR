import { parseDatabaseEnv } from '../../config/database-env';
import { connectDatabase } from '../database';
import { runMigrations } from '../run-migrations';

async function main(): Promise<void> {
  const connection = connectDatabase(parseDatabaseEnv(process.env).DATABASE_URL);
  try {
    await runMigrations(connection.db);
    console.info('Migrations are up to date');
  } finally {
    await connection.close();
  }
}

void main();
