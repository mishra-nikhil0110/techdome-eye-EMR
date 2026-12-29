import type { ErrorCode } from '@eye-emr/shared';

export type ErrorFields = Record<string, string>;

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly fields?: ErrorFields,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
