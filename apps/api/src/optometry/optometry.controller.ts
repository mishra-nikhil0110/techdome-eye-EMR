import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import {
  addComplaintSchema,
  addIopSchema,
  glassRxSchema,
  visionReadingSchema,
} from '@eye-emr/shared';
import type {
  AddComplaintInput,
  AddIopInput,
  GlassRx,
  SavedVersion,
  SessionUser,
  VisionReading,
  Workup,
} from '@eye-emr/shared';
import { CurrentUser, Roles } from '../auth/access.decorators';
import { idPipe } from '../common/validation/id-pipe';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe';
import { OptometryService } from './optometry.service';
import { WorkupService } from './workup.service';

@Roles('OPTOMETRIST')
@Controller('visits/:visitId')
export class OptometryController {
  constructor(
    @Inject(OptometryService) private readonly optometry: OptometryService,
    @Inject(WorkupService) private readonly workupService: WorkupService,
  ) {}

  @Roles('OPTOMETRIST', 'DOCTOR', 'COUNSELOR', 'BILLING')
  @Get('workup')
  getWorkup(@Param('visitId', idPipe) visitId: string): Promise<Workup> {
    return this.workupService.get(visitId);
  }

  @Post('complaints')
  @HttpCode(204)
  addComplaint(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(addComplaintSchema)) input: AddComplaintInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.optometry.addComplaint(visitId, input, user.id);
  }

  @Delete('complaints/:id')
  @HttpCode(204)
  removeComplaint(
    @Param('visitId', idPipe) visitId: string,
    @Param('id', idPipe) id: string,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.optometry.removeComplaint(visitId, id, user.id);
  }

  @Put('vision')
  saveVision(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(visionReadingSchema)) reading: VisionReading,
    @CurrentUser() user: SessionUser,
  ): Promise<SavedVersion> {
    return this.optometry.saveVision(visitId, reading, user.id);
  }

  @Put('glass-rx')
  saveGlassRx(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(glassRxSchema)) rx: GlassRx,
    @CurrentUser() user: SessionUser,
  ): Promise<SavedVersion> {
    return this.optometry.saveGlassRx(visitId, rx, user.id);
  }

  @Post('iop')
  @HttpCode(204)
  addIop(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(addIopSchema)) input: AddIopInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.optometry.addIop(visitId, input, user.id);
  }

  @Delete('iop/:id')
  @HttpCode(204)
  removeIop(
    @Param('visitId', idPipe) visitId: string,
    @Param('id', idPipe) id: string,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.optometry.removeIop(visitId, id, user.id);
  }

  @Post('send-to-doctor')
  @HttpCode(204)
  sendToDoctor(
    @Param('visitId', idPipe) visitId: string,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.optometry.sendToDoctor(visitId, user.id);
  }
}
