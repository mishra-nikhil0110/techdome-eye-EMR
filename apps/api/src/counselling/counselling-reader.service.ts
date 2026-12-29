import { Inject, Injectable } from '@nestjs/common';
import { estimateBooking, hospitalDate, hospitalInstant, nextWorkingDay } from '@eye-emr/shared';
import type { BookingPlan, CounsellingDashboard, OtSlot, ServiceItem } from '@eye-emr/shared';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { MasterService } from '../masters/master.service';
import { BOOKING_REPOSITORY } from './booking.repository';
import type { BookingRecord, BookingRepository, CounsellingRecord } from './booking.repository';

type ServiceMap = ReadonlyMap<string, ServiceItem>;

@Injectable()
export class CounsellingReader {
  constructor(
    @Inject(BOOKING_REPOSITORY) private readonly bookings: BookingRepository,
    @Inject(MasterService) private readonly masterService: MasterService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  listSlots(date: string): Promise<OtSlot[]> {
    return this.bookings.listSlots(date);
  }

  async getPlan(visitId: string): Promise<BookingPlan> {
    const advice = await this.bookings.findAdvice(visitId);
    if (!advice) {
      throw new AppError('NOT_FOUND', 'No surgery was advised for this visit');
    }
    const [booking, holidays] = await Promise.all([
      this.bookings.findBooking(advice.id),
      this.bookings.listHolidays(),
    ]);
    const bookedIds = booking?.services.map((item) => item.serviceId) ?? [];
    const services = await this.masterService.getServices([advice.packageServiceId, ...bookedIds]);
    const surgeryDate = nextWorkingDay(hospitalDate(this.clock.now()), holidays);
    return {
      package: requireItem(services, advice.packageServiceId),
      booking: booking ? toBooking(booking, services) : null,
      defaults: { surgeonId: advice.doctorId, surgeryDate, eye: advice.eye },
    };
  }

  async getDashboard(): Promise<CounsellingDashboard> {
    const today = hospitalDate(this.clock.now());
    const [changed, followUps, otList] = await Promise.all([
      this.bookings.listChangedSince(hospitalInstant(today, '00:00')),
      this.bookings.listFollowUpsDue(today),
      this.bookings.listOperations(today),
    ]);
    const counsellings = await this.withNetAmounts(changed);
    const count = (status: string) => changed.filter((item) => item.status === status).length;
    return {
      counts: {
        counselled: changed.length,
        booked: count('CONFIRMED'),
        pending: count('PENDING'),
        followUpsDue: followUps.length,
      },
      counsellings,
      followUps,
      otList,
    };
  }

  private async withNetAmounts(
    records: readonly CounsellingRecord[],
  ): Promise<CounsellingDashboard['counsellings']> {
    const ids = records.flatMap((record) => [
      record.packageServiceId,
      ...record.services.map((item) => item.serviceId),
    ]);
    const services = await this.masterService.getServices(ids);
    return records.map(
      ({ packageServiceId, bedCategory, discountBps, services: booked, ...patient }) => {
        const items = [{ serviceId: packageServiceId, discountBps }, ...booked].map((item) => ({
          ...requireItem(services, item.serviceId),
          discountBps: item.discountBps,
        }));
        return { ...patient, netPaise: estimateBooking(items, bedCategory).netPaise };
      },
    );
  }
}

const toBooking = (
  { id: _id, services: booked, ...booking }: BookingRecord,
  services: ServiceMap,
): NonNullable<BookingPlan['booking']> => ({
  ...booking,
  services: booked.map(({ serviceId, eye, discountBps }) => ({
    service: requireItem(services, serviceId),
    eye,
    discountBps,
  })),
});

function requireItem(services: ServiceMap, id: string): ServiceItem {
  const service = services.get(id);
  if (!service) {
    throw new Error('A booked service is missing from the service master');
  }
  return service;
}
