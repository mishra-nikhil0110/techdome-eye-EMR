import type { PipeTransform } from '@nestjs/common';
import type { ZodError, ZodType } from 'zod';
import { AppError } from '../errors/app-error';
import type { ErrorFields } from '../errors/app-error';

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new AppError(
        'VALIDATION_FAILED',
        'Check the highlighted fields',
        toFields(result.error),
      );
    }
    return result.data;
  }
}

function toFields(error: ZodError): ErrorFields {
  const entries = error.issues.map((issue) => [issue.path.join('.') || 'body', issue.message]);
  return Object.fromEntries(entries.toReversed()) as ErrorFields;
}
