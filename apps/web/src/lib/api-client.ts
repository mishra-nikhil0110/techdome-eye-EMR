import { apiErrorSchema } from '@eye-emr/shared';
import type { ErrorCode } from '@eye-emr/shared';
import type { ZodType } from 'zod';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOptions {
  readonly method?: Method;
  readonly body?: unknown;
  readonly signal?: AbortSignal;
}

export class ApiRequestError extends Error {
  constructor(
    readonly code: ErrorCode | 'UNREACHABLE',
    message: string,
    readonly fields: Readonly<Record<string, string>> = {},
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export async function requestJson<T>(
  path: string,
  schema: ZodType<T>,
  options: RequestOptions = {},
): Promise<T> {
  const response = await send(path, options);
  return schema.parse(await response.json());
}

export async function requestVoid(path: string, options: RequestOptions = {}): Promise<void> {
  await send(path, options);
}

async function send(path: string, { method, body, signal }: RequestOptions): Promise<Response> {
  const response = await fetch(`/api${path}`, {
    method: method ?? 'GET',
    cache: 'no-store',
    signal: signal ?? null,
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  if (!response.ok) {
    throw await toRequestError(response);
  }
  return response;
}

async function toRequestError(response: Response): Promise<ApiRequestError> {
  const payload: unknown = await response.json().catch(() => undefined);
  const result = apiErrorSchema.safeParse(payload);
  if (!result.success) {
    return new ApiRequestError('UNREACHABLE', 'The service is not responding. Try again.');
  }
  const { code, message, fields } = result.data.error;
  return new ApiRequestError(code, message, fields);
}
