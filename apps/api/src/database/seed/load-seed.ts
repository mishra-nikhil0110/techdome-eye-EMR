import rawSeed from './eye-emr-seed.json';
import { seedSchema } from './seed-schema';
import type { SeedData } from './seed-schema';

export const loadSeed = (): SeedData => seedSchema.parse(rawSeed);
