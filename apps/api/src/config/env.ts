import { z } from 'zod';
import { databaseEnvSchema } from './database-env';
import { parseVariables } from './parse-variables';

export const ENV = Symbol('ENV');

const envSchema = databaseEnvSchema.extend({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
});

export type Env = z.infer<typeof envSchema>;

export const parseEnv = (source: NodeJS.ProcessEnv): Env => parseVariables(envSchema, source);
