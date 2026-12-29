import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import { loginSchema, ROLES } from '@eye-emr/shared';
import type { LoginInput, SessionUser } from '@eye-emr/shared';
import type { Request, Response } from 'express';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe';
import { ENV } from '../config/env';
import type { Env } from '../config/env';
import { CurrentUser, Public, Roles } from './access.decorators';
import { AuthService } from './auth.service';
import { clearSessionCookie, readSessionToken, writeSessionCookie } from './session-cookie';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) input: LoginInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionUser> {
    const session = await this.authService.login(input);
    writeSessionCookie(response, session, this.env);
    return session.user;
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.authService.logout(readSessionToken(request) ?? '');
    clearSessionCookie(response, this.env);
  }

  @Roles(...ROLES)
  @Get('me')
  me(@CurrentUser() user: SessionUser): SessionUser {
    return user;
  }
}
