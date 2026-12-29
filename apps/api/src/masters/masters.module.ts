import { Module } from '@nestjs/common';
import { DrizzleMasterAdminRepository } from './drizzle-master-admin.repository';
import { DrizzleMasterRepository } from './drizzle-master.repository';
import { InMemoryMasterCache } from './in-memory-master-cache';
import { MasterAdminController } from './master-admin.controller';
import { MASTER_ADMIN_REPOSITORY } from './master-admin.repository';
import { MasterAdminService } from './master-admin.service';
import { MASTER_CACHE } from './master-cache';
import { MasterController } from './master.controller';
import { MASTER_REPOSITORY } from './master.repository';
import { MasterService } from './master.service';

@Module({
  controllers: [MasterController, MasterAdminController],
  providers: [
    MasterService,
    MasterAdminService,
    { provide: MASTER_ADMIN_REPOSITORY, useClass: DrizzleMasterAdminRepository },
    { provide: MASTER_REPOSITORY, useClass: DrizzleMasterRepository },
    { provide: MASTER_CACHE, useClass: InMemoryMasterCache },
  ],
  exports: [MasterService, MASTER_CACHE],
})
export class MastersModule {}
