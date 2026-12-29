import { createParamDecorator, SetMetadata } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Role, SessionUser } from '@eye-emr/shared';
import type { Request } from 'express';
import { AppError } from '../common/errors/app-error';

export const PUBLIC_ACCESS = 'PUBLIC_ACCESS';
export const ALLOWED_ROLES = 'ALLOWED_ROLES';

export interface SessionRequest extends Request {
  sessionUser?: SessionUser;
}

export const Public = () => SetMetadata(PUBLIC_ACCESS, true);
export const Roles = (...roles: readonly Role[]) => SetMetadata(ALLOWED_ROLES, roles);

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const user = context.switchToHttp().getRequest<SessionRequest>().sessionUser;
  if (!user) {
    throw new AppError('UNAUTHENTICATED', 'Sign in to continue');
  }
  return user;
});
