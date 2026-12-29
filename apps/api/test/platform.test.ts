import 'reflect-metadata';
import { Body, Controller, Get, Logger, Module, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { apiErrorSchema, healthSchema } from '@eye-emr/shared';
import request from 'supertest';
import { z } from 'zod';
import { AppModule } from '../src/app.module';
import { Public } from '../src/auth/access.decorators';
import { CLOCK } from '../src/common/clock';
import { ZodValidationPipe } from '../src/common/validation/zod-validation.pipe';
import { ENV, parseEnv } from '../src/config/env';
import { configureApp } from '../src/configure-app';

const probeSchema = z.object({ name: z.string().min(1) });
const NOW = new Date('2026-12-04T04:00:00.000Z');

@Public()
@Controller('probe')
class ProbeController {
  @Post()
  echo(@Body(new ZodValidationPipe(probeSchema)) body: z.infer<typeof probeSchema>) {
    return body;
  }

  @Get('crash')
  crash(): never {
    throw new Error('Ajay 9000000001');
  }
}

@Module({ imports: [AppModule], controllers: [ProbeController] })
class ProbeModule {}

describe('platform', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [ProbeModule] })
      .overrideProvider(ENV)
      .useValue(parseEnv({ DATABASE_URL: 'postgresql://localhost/unused' }))
      .overrideProvider(CLOCK)
      .useValue({ now: () => NOW })
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('reports health without allowing caches', async () => {
    const response = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(healthSchema.parse(response.body)).toEqual({ status: 'ok', time: NOW.toISOString() });
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('returns the shared error shape without echoing the URL', async () => {
    const response = await request(app.getHttpServer()).get('/api/9000000001').expect(404);
    const { error } = apiErrorSchema.parse(response.body);
    expect(error.code).toBe('NOT_FOUND');
    expect(error.requestId).toBe(response.headers['x-request-id']);
    expect(response.text).not.toContain('9000000001');
  });

  it('lists invalid fields', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/probe')
      .send({ name: '' })
      .expect(422);
    const { error } = apiErrorSchema.parse(response.body);
    expect(error.code).toBe('VALIDATION_FAILED');
    expect(Object.keys(error.fields ?? {})).toEqual(['name']);
  });

  it('accepts valid input', async () => {
    const response = await request(app.getHttpServer()).post('/api/probe').send({ name: 'ok' });
    expect(response.status).toBe(201);
    expect(response.body).toEqual({ name: 'ok' });
  });

  it('rejects malformed JSON as a bad request', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/probe')
      .set('Content-Type', 'application/json')
      .send('{bad')
      .expect(400);
    expect(apiErrorSchema.parse(response.body).error.code).toBe('BAD_REQUEST');
  });

  it('keeps unexpected error text out of responses and logs', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const response = await request(app.getHttpServer()).get('/api/probe/crash').expect(500);
    expect(apiErrorSchema.parse(response.body).error.code).toBe('INTERNAL_ERROR');
    expect(response.text).not.toContain('Ajay');
    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(log.mock.calls)).not.toContain('Ajay');
    log.mockRestore();
  });
});
