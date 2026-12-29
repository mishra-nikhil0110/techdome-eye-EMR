import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { Controller, Get, Module } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { SessionUser } from '@eye-emr/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { Roles } from '../src/auth/access.decorators';
import { SESSION_REPOSITORY, USER_REPOSITORY } from '../src/auth/auth.repositories';
import type {
  NewSession,
  SessionRepository,
  UserCredentials,
  UserRepository,
} from '../src/auth/auth.repositories';
import { hashPassword } from '../src/auth/password';
import { CLOCK } from '../src/common/clock';
import { ENV, parseEnv } from '../src/config/env';
import { configureApp } from '../src/configure-app';

const HOUR_MS = 60 * 60 * 1000;
const password = randomUUID();
const optometrist: SessionUser = { id: randomUUID(), displayName: 'Meena', role: 'OPTOMETRIST' };

class FakeUsers implements UserRepository {
  constructor(private readonly passwordHash: string) {}

  findCredentials(username: string): Promise<UserCredentials | undefined> {
    const isKnown = username === 'optometrist';
    return Promise.resolve(
      isKnown ? { user: optometrist, passwordHash: this.passwordHash } : undefined,
    );
  }
}

class FakeSessions implements SessionRepository {
  private readonly sessions = new Map<string, NewSession>();

  create(session: NewSession): Promise<void> {
    this.sessions.set(session.tokenHash, session);
    return Promise.resolve();
  }

  findUser(tokenHash: string, now: Date): Promise<SessionUser | undefined> {
    const session = this.sessions.get(tokenHash);
    return Promise.resolve(session && session.expiresAt > now ? optometrist : undefined);
  }

  delete(tokenHash: string): Promise<void> {
    this.sessions.delete(tokenHash);
    return Promise.resolve();
  }

  deleteExpired(): Promise<void> {
    return Promise.resolve();
  }
}

@Controller('probe')
class ProbeController {
  @Roles('OPTOMETRIST')
  @Get('optometry')
  optometry() {
    return { ok: true };
  }

  @Roles('BILLING')
  @Get('billing')
  billing() {
    return { ok: true };
  }

  @Get('undeclared')
  undeclared() {
    return { ok: true };
  }
}

@Module({ imports: [AppModule], controllers: [ProbeController] })
class ProbeModule {}

describe('sign in and roles', () => {
  let app: NestExpressApplication;
  let now = new Date('2026-12-04T04:00:00.000Z');

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [ProbeModule] })
      .overrideProvider(ENV)
      .useValue(parseEnv({ DATABASE_URL: 'postgresql://localhost/unused' }))
      .overrideProvider(CLOCK)
      .useValue({ now: () => now })
      .overrideProvider(USER_REPOSITORY)
      .useValue(new FakeUsers(await hashPassword(password)))
      .overrideProvider(SESSION_REPOSITORY)
      .useValue(new FakeSessions())
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const signIn = async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send({ username: ' Optometrist ', password }).expect(200);
    return agent;
  };

  it.each([
    { username: 'optometrist', password: 'wrong' },
    { username: 'nobody', password },
  ])('gives the same answer for a wrong password or username', async (credentials) => {
    const response = await request(app.getHttpServer()).post('/api/auth/login').send(credentials);
    expect(response.status).toBe(401);
    expect(response.text).toContain('The username or password is incorrect');
  });

  it('sets a cookie that scripts cannot read', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: 'optometrist', password });
    expect(response.body).toEqual(optometrist);
    expect(String(response.headers['set-cookie'])).toMatch(/HttpOnly; SameSite=Lax/);
  });

  it('enforces the role on every endpoint and denies undeclared ones', async () => {
    const agent = await signIn();
    await agent.get('/api/auth/me').expect(200, optometrist);
    await agent.get('/api/probe/optometry').expect(200);
    await agent.get('/api/probe/billing').expect(403);
    await agent.get('/api/probe/undeclared').expect(403);
  });

  it('rejects requests without a session', async () => {
    await request(app.getHttpServer()).get('/api/probe/optometry').expect(401);
  });

  it('ends the session on sign out', async () => {
    const agent = await signIn();
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('expires the session after 12 hours', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: 'optometrist', password });
    const cookie = String(response.headers['set-cookie']).split(';')[0] ?? '';
    now = new Date(now.getTime() + 13 * HOUR_MS);
    await request(app.getHttpServer()).get('/api/auth/me').set('Cookie', cookie).expect(401);
  });
});
