import { Global, Module } from '@nestjs/common';
import { AUDIT_REPOSITORY } from './audit.repository';
import { DrizzleAuditRepository } from './drizzle-audit.repository';

@Global()
@Module({
  providers: [{ provide: AUDIT_REPOSITORY, useClass: DrizzleAuditRepository }],
  exports: [AUDIT_REPOSITORY],
})
export class AuditModule {}
