import { hashPassword } from '../../auth/password';
import { parseSeedEnv } from '../../config/database-env';
import { connectDatabase } from '../database';
import { loadSeed } from '../seed/load-seed';
import { seedDatabase } from '../seed/seed-database';

async function main(): Promise<void> {
  const env = parseSeedEnv(process.env);
  const connection = connectDatabase(env.DATABASE_URL);
  try {
    await seedDatabase(connection.db, loadSeed(), await hashPassword(env.SEED_USER_PASSWORD));
    console.info('Seed data is loaded');
  } finally {
    await connection.close();
  }
}

void main();
