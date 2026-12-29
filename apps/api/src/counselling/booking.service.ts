import { Inject, Injectable } from '@nestjs/common';
import {
  BOOKING_FIELD_LABELS,
  canMoveBooking,
  estimateBooking,
  hospitalDate,
  missingBookingFields,
} from '@eye-emr/shared';
import type {
  Booking,
  CancelBookingInput,
  ConfirmBookingInput,
  PendingBookingInput,
  PostponeBookingInput,
} from '@eye-emr/shared';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { MasterService } from '../masters/master.service';
import { StaffService } from '../staff/staff.service';
import { ClinicalVisitService } from '../visits/clinical-visit.service';
import type { LockedVisit } from '../visits/visit.repository';
import { BOOKING_REPOSITORY } from './booking.repository';
import type {
  AdviceRecord,
  BookingRecord,
  BookingRepository,
  BookingWrite,
} from './booking.repository';

type Decision = Pick<BookingWrite, 'changes' | 'services'>;

interface Target {
  readonly advice: AdviceRecord;
  readonly current: BookingRecord | undefined;
}

interface Request {
  readonly visitId: string;
  readonly version: number;
  readonly userId: string;
}

const RELEASED_SLOT = { surgeryDate: null, theatre: null, slotStart: null } as const;

@Injectable()
export class BookingService {
  constructor(
    @Inject(BOOKING_REPOSITORY) private readonly bookings: BookingRepository,
    @Inject(ClinicalVisitService) private readonly clinicalVisit: ClinicalVisitService,
    @Inject(MasterService) private readonly masterService: MasterService,
    @Inject(StaffService) private readonly staffService: StaffService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async confirm(visitId: string, input: ConfirmBookingInput, userId: string): Promise<void> {
    const { version, services, ...details } = input;
    assertComplete(input);
    await this.assertBookable(input);
    await this.move({ visitId, version, userId }, 'CONFIRMED', async ({ advice }) => {
      await this.assertDiscountAllowed(advice, input);
      await this.assertSlotFree(input);
      const changes = { ...details, followUpDate: null, statusReason: null };
      return { changes: { ...changes, status: 'CONFIRMED' }, services };
    });
  }

  async keepPending(visitId: string, input: PendingBookingInput, userId: string): Promise<void> {
    const { version, services, ...details } = input;
    this.assertNotPast('followUpDate', input.followUpDate);
    await this.assertBookable(input);
    await this.move({ visitId, version, userId }, 'PENDING', () =>
      Promise.resolve({
        changes: { ...details, statusReason: null, status: 'PENDING' },
        services,
      }),
    );
  }

  async postpone(visitId: string, input: PostponeBookingInput, userId: string): Promise<void> {
    const { version, reason, followUpDate = null } = input;
    this.assertNotPast('followUpDate', followUpDate);
    await this.move({ visitId, version, userId }, 'POSTPONED', () =>
      Promise.resolve({
        changes: { ...RELEASED_SLOT, followUpDate, statusReason: reason, status: 'POSTPONED' },
      }),
    );
  }

  async cancel(visitId: string, input: CancelBookingInput, userId: string): Promise<void> {
    const { version, reason } = input;
    await this.move({ visitId, version, userId }, 'CANCELLED', async ({ current }) => {
      if (current && (await this.bookings.isBilled(current.id))) {
        throw new AppError('CONFLICT', 'This surgery is already on a bill');
      }
      return { changes: { followUpDate: null, statusReason: reason, status: 'CANCELLED' } };
    });
  }

  private async move(
    { visitId, version, userId }: Request,
    status: Booking['status'],
    decide: (target: Target) => Promise<Decision>,
  ): Promise<void> {
    await this.clinicalVisit.changeSigned(visitId, async (visit) => {
      const target = await this.findTarget(visitId);
      assertMovable(target.current, version, status);
      const decision = await decide(target);
      const entityId = await this.bookings.save({ ...target, ...decision }, userId);
      await this.clinicalVisit.record(
        {
          entity: 'surgery_booking',
          entityId,
          action: status,
          ...(target.current && { before: target.current }),
          after: decision,
        },
        userId,
      );
      await this.routePatient(visit, status, userId);
    });
  }

  private async findTarget(visitId: string): Promise<Target> {
    const advice = await this.bookings.findAdvice(visitId);
    if (!advice) {
      throw new AppError('CONFLICT', 'The doctor did not advise surgery for this visit');
    }
    return { advice, current: await this.bookings.findBooking(advice.id) };
  }

  private async routePatient(
    visit: LockedVisit,
    status: Booking['status'],
    userId: string,
  ): Promise<void> {
    const hasLeftCounselor = status !== 'PENDING' && visit.stage === 'COUNSELOR';
    const hasNewPackage = status === 'CONFIRMED' && visit.stage === 'DONE';
    if (hasLeftCounselor || hasNewPackage) {
      await this.clinicalVisit.moveTo(visit, 'BILLING', userId);
    }
  }

  private async assertBookable(input: ConfirmBookingInput): Promise<void> {
    this.assertNotPast('surgeryDate', input.surgeryDate);
    if (input.surgeonId) {
      await this.staffService.requireDoctor(input.surgeonId);
    }
    for (const { serviceId, eye } of input.services) {
      await this.masterService.requireService(
        serviceId,
        ['CONSULTATION', 'INVESTIGATION', 'PROCEDURE'],
        eye,
      );
    }
  }

  private assertNotPast(field: 'surgeryDate' | 'followUpDate', date: string | null): void {
    if (date && date < hospitalDate(this.clock.now())) {
      const message = 'The date cannot be in the past';
      throw new AppError('VALIDATION_FAILED', message, { [field]: message });
    }
  }

  private async assertDiscountAllowed(
    advice: AdviceRecord,
    input: ConfirmBookingInput,
  ): Promise<void> {
    const items = [
      { serviceId: advice.packageServiceId, discountBps: input.discountBps },
      ...input.services,
    ];
    const services = await this.masterService.getServices(items.map((item) => item.serviceId));
    const priced = items.flatMap(({ serviceId, discountBps }) => {
      const service = services.get(serviceId);
      return service ? [{ ...service, discountBps }] : [];
    });
    if (estimateBooking(priced, input.bedCategory).needsApproval) {
      const message = 'The discount is above the limit and needs approval';
      throw new AppError('VALIDATION_FAILED', message, { discountBps: message });
    }
  }

  private async assertSlotFree(input: ConfirmBookingInput): Promise<void> {
    const slots = input.surgeryDate ? await this.bookings.listSlots(input.surgeryDate) : [];
    const slot = slots.find(
      ({ theatre, startTime }) => theatre === input.theatre && startTime === input.slotStart,
    );
    if (!slot) {
      const message = 'Choose a slot from the list';
      throw new AppError('VALIDATION_FAILED', message, { slotStart: message });
    }
    if (slot.isTaken) {
      throw new AppError('CONFLICT', 'This slot is already booked. Choose another one.');
    }
  }
}

function assertComplete(input: ConfirmBookingInput): void {
  const missing = missingBookingFields(input);
  if (missing.length > 0) {
    const labels = missing.map((field) => BOOKING_FIELD_LABELS[field]);
    throw new AppError(
      'VALIDATION_FAILED',
      `Missing: ${labels.join(', ')}`,
      Object.fromEntries(missing.map((field) => [field, 'Required'])),
    );
  }
}

function assertMovable(
  current: BookingRecord | undefined,
  version: number,
  status: Booking['status'],
): void {
  if ((current?.version ?? 0) !== version) {
    throw new AppError('CONFLICT', 'Someone else changed this booking. Reload to see it.');
  }
  if (!canMoveBooking(current?.status, status)) {
    throw new AppError('CONFLICT', 'This booking can no longer be changed that way');
  }
}
