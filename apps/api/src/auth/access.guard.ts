import { Inject, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@eye-emr/shared';
import { AppError } from '../common/errors/app-error';
import { ALLOWED_ROLES, PUBLIC_ACCESS } from './access.decorators';
import type { SessionRequest } from './access.decorators';
import { AuthService } from './auth.service';
import { readSessionToken } from './session-cookie';

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AuthService) private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.isPublic(context)) {
      return true;
    }
    const request = context.switchToHttp().getRequest<SessionRequest>();
    const user = await this.authService.authenticate(readSessionToken(request) ?? '');
    const allowedRoles = this.allowedRoles(context);
    if (!allowedRoles.includes(user.role)) {
      throw new AppError('FORBIDDEN', 'Your role cannot do this');
    }
    request.sessionUser = user;
    return true;
  }

  private isPublic(context: ExecutionContext): boolean {
    return (
      this.reflector.getAllAndOverride<boolean | undefined>(PUBLIC_ACCESS, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false
    );
  }

  private allowedRoles(context: ExecutionContext): readonly Role[] {
    return (
      this.reflector.getAllAndOverride<readonly Role[] | undefined>(ALLOWED_ROLES, [
        context.getHandler(),
        context.getClass(),
      ]) ?? []
    );
  }
}
