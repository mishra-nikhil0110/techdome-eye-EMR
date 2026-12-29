import { Module } from '@nestjs/common';
import { DrizzleMasterRepository } from './drizzle-master.repository';
import { InMemoryMasterCache } from './in-memory-master-cache';
import { MASTER_CACHE } from './master-cache';
import { MasterController } from './master.controller';
import { MASTER_REPOSITORY } from './master.repository';
import { MasterService } from './master.service';

@Module({
  controllers: [MasterController],
  providers: [
    MasterService,
    { provide: MASTER_REPOSITORY, useClass: DrizzleMasterRepository },
    { provide: MASTER_CACHE, useClass: InMemoryMasterCache },
  ],
  exports: [MasterService, MASTER_CACHE],
})
export class MastersModule {}
