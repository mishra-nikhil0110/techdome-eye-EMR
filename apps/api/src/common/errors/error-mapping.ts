import { HttpException } from '@nestjs/common';
import type { ErrorCode } from '@eye-emr/shared';
import { AppError } from './app-error';

export const STATUS_BY_CODE: Readonly<Record<ErrorCode, number>> = {
  VALIDATION_FAILED: 422,
  BAD_REQUEST: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
};

const HTTP_ERRORS: ReadonlyMap<number, AppError> = new Map([
  [400, new AppError('BAD_REQUEST', 'The request could not be read')],
  [401, new AppError('UNAUTHENTICATED', 'Sign in to continue')],
  [403, new AppError('FORBIDDEN', 'You do not have access to this action')],
  [404, new AppError('NOT_FOUND', 'Not found')],
  [409, new AppError('CONFLICT', 'The record has changed')],
]);

const INTERNAL_ERROR = new AppError('INTERNAL_ERROR', 'Something went wrong');

export function toAppError(exception: unknown): AppError {
  if (exception instanceof AppError) {
    return exception;
  }
  if (exception instanceof HttpException) {
    return HTTP_ERRORS.get(exception.getStatus()) ?? INTERNAL_ERROR;
  }
  return INTERNAL_ERROR;
}
