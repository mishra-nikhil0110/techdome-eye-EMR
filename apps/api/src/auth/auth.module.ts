import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AccessGuard } from './access.guard';
import { AuthController } from './auth.controller';
import { SESSION_REPOSITORY, USER_REPOSITORY } from './auth.repositories';
import { AuthService } from './auth.service';
import { DrizzleSessionRepository } from './drizzle-session.repository';
import { DrizzleUserRepository } from './drizzle-user.repository';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    { provide: USER_REPOSITORY, useClass: DrizzleUserRepository },
    { provide: SESSION_REPOSITORY, useClass: DrizzleSessionRepository },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AuthModule {}
