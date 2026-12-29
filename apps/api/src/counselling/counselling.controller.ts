import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import {
  cancelBookingSchema,
  confirmBookingSchema,
  pendingBookingSchema,
  postponeBookingSchema,
  slotSearchSchema,
} from '@eye-emr/shared';
import type {
  BookingPlan,
  CancelBookingInput,
  ConfirmBookingInput,
  CounsellingDashboard,
  OtSlot,
  PendingBookingInput,
  PostponeBookingInput,
  SessionUser,
  SlotSearch,
} from '@eye-emr/shared';
import { CurrentUser, Roles } from '../auth/access.decorators';
import { idPipe } from '../common/validation/id-pipe';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe';
import { BookingService } from './booking.service';
import { CounsellingReader } from './counselling-reader.service';

@Roles('COUNSELOR')
@Controller()
export class CounsellingController {
  constructor(
    @Inject(BookingService) private readonly bookingService: BookingService,
    @Inject(CounsellingReader) private readonly reader: CounsellingReader,
  ) {}

  @Get('counselling/dashboard')
  getDashboard(): Promise<CounsellingDashboard> {
    return this.reader.getDashboard();
  }

  @Get('ot-slots')
  listSlots(
    @Query(new ZodValidationPipe(slotSearchSchema)) { date }: SlotSearch,
  ): Promise<OtSlot[]> {
    return this.reader.listSlots(date);
  }

  @Get('visits/:visitId/booking')
  getPlan(@Param('visitId', idPipe) visitId: string): Promise<BookingPlan> {
    return this.reader.getPlan(visitId);
  }

  @Post('visits/:visitId/booking/confirm')
  @HttpCode(204)
  confirm(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(confirmBookingSchema)) input: ConfirmBookingInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.bookingService.confirm(visitId, input, user.id);
  }

  @Post('visits/:visitId/booking/pending')
  @HttpCode(204)
  keepPending(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(pendingBookingSchema)) input: PendingBookingInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.bookingService.keepPending(visitId, input, user.id);
  }

  @Post('visits/:visitId/booking/postpone')
  @HttpCode(204)
  postpone(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(postponeBookingSchema)) input: PostponeBookingInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.bookingService.postpone(visitId, input, user.id);
  }

  @Post('visits/:visitId/booking/cancel')
  @HttpCode(204)
  cancel(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(cancelBookingSchema)) input: CancelBookingInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.bookingService.cancel(visitId, input, user.id);
  }
}
