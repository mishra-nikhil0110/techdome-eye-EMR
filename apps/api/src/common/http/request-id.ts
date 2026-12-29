import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const REQUEST_ID_HEADER = 'X-Request-Id';

export function assignRequestId(_request: Request, response: Response, next: NextFunction): void {
  response.setHeader(REQUEST_ID_HEADER, randomUUID());
  next();
}

export function readRequestId(response: Response): string {
  return response.get(REQUEST_ID_HEADER) ?? 'unknown';
}
