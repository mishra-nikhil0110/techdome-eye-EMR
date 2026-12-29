import { Catch, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { ApiError } from '@eye-emr/shared';
import type { Response } from 'express';
import { readRequestId } from '../http/request-id';
import type { AppError } from './app-error';
import { STATUS_BY_CODE, toAppError } from './error-mapping';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const error = toAppError(exception);
    const requestId = readRequestId(response);
    this.logUnexpected(exception, error, requestId);
    response.status(STATUS_BY_CODE[error.code]).json(toBody(error, requestId));
  }

  private logUnexpected(exception: unknown, error: AppError, requestId: string): void {
    if (error.code === 'INTERNAL_ERROR') {
      this.logger.error({ requestId, ...describeSafely(exception) });
    }
  }
}

function toBody(error: AppError, requestId: string): ApiError {
  const { code, message, fields } = error;
  return { error: { code, message, ...(fields && { fields }), requestId } };
}

function describeSafely(exception: unknown): { name: string; frames: string[] } {
  if (!(exception instanceof Error)) {
    return { name: typeof exception, frames: [] };
  }
  const lines = exception.stack?.split('\n') ?? [];
  const frames = lines.map((line) => line.trim()).filter((line) => line.startsWith('at '));
  return { name: exception.name, frames };
}
