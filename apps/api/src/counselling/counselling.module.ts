import { Module } from '@nestjs/common';
import { MastersModule } from '../masters/masters.module';
import { StaffModule } from '../staff/staff.module';
import { VisitsModule } from '../visits/visits.module';
import { BOOKING_REPOSITORY } from './booking.repository';
import { BookingService } from './booking.service';
import { CounsellingReader } from './counselling-reader.service';
import { CounsellingController } from './counselling.controller';
import { DrizzleBookingRepository } from './drizzle-booking.repository';

@Module({
  imports: [MastersModule, StaffModule, VisitsModule],
  controllers: [CounsellingController],
  providers: [
    BookingService,
    CounsellingReader,
    { provide: BOOKING_REPOSITORY, useClass: DrizzleBookingRepository },
  ],
  exports: [BOOKING_REPOSITORY],
})
export class CounsellingModule {}
