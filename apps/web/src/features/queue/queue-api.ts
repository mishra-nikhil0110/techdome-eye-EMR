import { queueSchema } from '@eye-emr/shared';
import type { Queue } from '@eye-emr/shared';
import { requestJson } from '@/lib/api-client';

export const fetchQueue = ({ signal }: { signal: AbortSignal }): Promise<Queue> =>
  requestJson('/queue', queueSchema, { signal });
