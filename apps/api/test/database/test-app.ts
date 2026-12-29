import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { hashPassword } from '../../src/auth/password';
import { CLOCK } from '../../src/common/clock';
import { ENV, parseEnv } from '../../src/config/env';
import { configureApp } from '../../src/configure-app';
import { loadSeed } from '../../src/database/seed/load-seed';
import { seedDatabase } from '../../src/database/seed/seed-database';
import { createTestDatabase } from './test-database';
import type { TestDatabase } from './test-database';

export interface TestApp {
  readonly database: TestDatabase;
  signIn(username: string): Promise<ReturnType<typeof request.agent>>;
  close(): Promise<void>;
}

export async function createTestApp(now: () => Date = () => new Date()): Promise<TestApp> {
  const database = await createTestDatabase();
  const password = randomUUID();
  await seedDatabase(database.db, loadSeed(), await hashPassword(password));
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENV)
    .useValue(parseEnv({ DATABASE_URL: database.url }))
    .overrideProvider(CLOCK)
    .useValue({ now })
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  return {
    database,
    signIn: async (username) => {
      const agent = request.agent(app.getHttpServer());
      await agent.post('/api/auth/login').send({ username, password }).expect(200);
      return agent;
    },
    close: async () => {
      await app.close();
      await database.close();
    },
  };
}
