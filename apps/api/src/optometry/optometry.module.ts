import { Module } from '@nestjs/common';
import { MastersModule } from '../masters/masters.module';
import { PatientsModule } from '../patients/patients.module';
import { VisitsModule } from '../visits/visits.module';
import { DrizzleOptometryRepository } from './drizzle-optometry.repository';
import { OptometryController } from './optometry.controller';
import { OPTOMETRY_REPOSITORY } from './optometry.repository';
import { OptometryService } from './optometry.service';
import { WorkupService } from './workup.service';

@Module({
  imports: [MastersModule, PatientsModule, VisitsModule],
  controllers: [OptometryController],
  providers: [
    OptometryService,
    WorkupService,
    { provide: OPTOMETRY_REPOSITORY, useClass: DrizzleOptometryRepository },
  ],
  exports: [WorkupService],
})
export class OptometryModule {}
