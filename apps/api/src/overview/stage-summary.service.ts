import { Inject, Injectable } from '@nestjs/common';
import type { Role, StageSummary } from '@eye-emr/shared';
import { BillReader } from '../billing/bill-reader.service';
import { ConsultationReader } from '../consultation/consultation-reader.service';
import { BOOKING_REPOSITORY } from '../counselling/booking.repository';
import type { BookingRepository } from '../counselling/booking.repository';
import { MasterService } from '../masters/master.service';
import { WorkupService } from '../optometry/workup.service';
import { summarizeBilling, summarizeConsultation, summarizeWorkup } from './stage-summaries';

const CLINICAL_ROLES: readonly Role[] = ['OPTOMETRIST', 'DOCTOR', 'COUNSELOR', 'BILLING'];

@Injectable()
export class StageSummaryService {
  constructor(
    @Inject(WorkupService) private readonly workups: WorkupService,
    @Inject(ConsultationReader) private readonly consultations: ConsultationReader,
    @Inject(BOOKING_REPOSITORY) private readonly bookings: BookingRepository,
    @Inject(BillReader) private readonly bills: BillReader,
    @Inject(MasterService) private readonly masterService: MasterService,
  ) {}

  async list(visitId: string, role: Role): Promise<StageSummary[]> {
    if (!CLINICAL_ROLES.includes(role)) {
      return [];
    }
    const [workup, consultation, booking, billing] = await Promise.all([
      this.workups.get(visitId),
      this.consultations.get(visitId),
      this.summarizeBooking(visitId),
      this.bills.getVisitBilling(visitId),
    ]);
    return [
      summarizeWorkup(workup),
      summarizeConsultation(consultation),
      booking,
      summarizeBilling(billing),
    ];
  }

  private async summarizeBooking(visitId: string): Promise<StageSummary> {
    const advice = await this.bookings.findAdvice(visitId);
    const booking = advice && (await this.bookings.findBooking(advice.id));
    if (!booking) {
      return { stage: 'COUNSELOR', lines: [] };
    }
    const services = await this.masterService.getServices([advice.packageServiceId]);
    const { status, surgeryDate, theatre, slotStart } = booking;
    const slot = [surgeryDate, theatre, slotStart].filter(Boolean).join(', ');
    return {
      stage: 'COUNSELOR',
      lines: [
        `${services.get(advice.packageServiceId)?.name ?? 'Surgery'}: ${status.toLowerCase()}`,
        ...(status === 'CONFIRMED' ? [slot] : []),
      ],
    };
  }
}
