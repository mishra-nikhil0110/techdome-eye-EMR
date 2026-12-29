import { z } from 'zod';
import { parseVariables } from './parse-variables';

export const databaseEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

const seedEnvSchema = databaseEnvSchema.extend({
  SEED_USER_PASSWORD: z.string().min(8),
});

export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
export type SeedEnv = z.infer<typeof seedEnvSchema>;

export const parseDatabaseEnv = (source: NodeJS.ProcessEnv): DatabaseEnv =>
  parseVariables(databaseEnvSchema, source);

export const parseSeedEnv = (source: NodeJS.ProcessEnv): SeedEnv =>
  parseVariables(seedEnvSchema, source);
