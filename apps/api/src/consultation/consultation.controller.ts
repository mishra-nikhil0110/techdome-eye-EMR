import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import {
  addDiagnosisSchema,
  addMedicineSchema,
  addOrderSchema,
  overrideAllergySchema,
  reviewInputSchema,
  surgeryAdviceInputSchema,
} from '@eye-emr/shared';
import type {
  AddDiagnosisInput,
  AddMedicineInput,
  AddOrderInput,
  Consultation,
  OverrideAllergyInput,
  ReviewInput,
  SessionUser,
  SurgeryAdviceInput,
} from '@eye-emr/shared';
import { CurrentUser, Roles } from '../auth/access.decorators';
import { idPipe } from '../common/validation/id-pipe';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe';
import { ConsultationReader } from './consultation-reader.service';
import { ConsultationService } from './consultation.service';
import { SigningService } from './signing.service';

@Roles('DOCTOR')
@Controller('visits/:visitId')
export class ConsultationController {
  constructor(
    @Inject(ConsultationService) private readonly consultations: ConsultationService,
    @Inject(ConsultationReader) private readonly reader: ConsultationReader,
    @Inject(SigningService) private readonly signing: SigningService,
  ) {}

  @Roles('OPTOMETRIST', 'DOCTOR', 'COUNSELOR', 'BILLING')
  @Get('consultation')
  getConsultation(@Param('visitId', idPipe) visitId: string): Promise<Consultation> {
    return this.reader.get(visitId);
  }

  @Post('diagnoses')
  @HttpCode(204)
  addDiagnosis(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(addDiagnosisSchema)) input: AddDiagnosisInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.consultations.addDiagnosis(visitId, input, user.id);
  }

  @Delete('diagnoses/:id')
  @HttpCode(204)
  removeDiagnosis(
    @Param('visitId', idPipe) visitId: string,
    @Param('id', idPipe) id: string,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.consultations.removeDiagnosis(visitId, id, user.id);
  }

  @Post('medicines')
  @HttpCode(204)
  addMedicine(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(addMedicineSchema)) input: AddMedicineInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.consultations.addMedicine(visitId, input, user.id);
  }

  @Put('medicines/:id/allergy-override')
  @HttpCode(204)
  overrideAllergy(
    @Param('visitId', idPipe) visitId: string,
    @Param('id', idPipe) id: string,
    @Body(new ZodValidationPipe(overrideAllergySchema)) { reason }: OverrideAllergyInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.consultations.overrideAllergy(visitId, id, reason, user.id);
  }

  @Delete('medicines/:id')
  @HttpCode(204)
  removeMedicine(
    @Param('visitId', idPipe) visitId: string,
    @Param('id', idPipe) id: string,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.consultations.remove('medicine', visitId, id, user.id);
  }

  @Post('orders')
  @HttpCode(204)
  addOrder(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(addOrderSchema)) input: AddOrderInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.consultations.addOrder(visitId, input, user.id);
  }

  @Delete('orders/:id')
  @HttpCode(204)
  removeOrder(
    @Param('visitId', idPipe) visitId: string,
    @Param('id', idPipe) id: string,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.consultations.remove('order', visitId, id, user.id);
  }

  @Put('surgery-advice')
  @HttpCode(204)
  saveSurgeryAdvice(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(surgeryAdviceInputSchema)) input: SurgeryAdviceInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.consultations.saveSurgeryAdvice(visitId, input, user.id);
  }

  @Delete('surgery-advice')
  @HttpCode(204)
  removeSurgeryAdvice(
    @Param('visitId', idPipe) visitId: string,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.consultations.removeSurgeryAdvice(visitId, user.id);
  }

  @Put('review')
  @HttpCode(204)
  saveReview(
    @Param('visitId', idPipe) visitId: string,
    @Body(new ZodValidationPipe(reviewInputSchema)) input: ReviewInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.consultations.saveReview(visitId, input, user.id);
  }

  @Post('sign')
  @HttpCode(204)
  sign(@Param('visitId', idPipe) visitId: string, @CurrentUser() user: SessionUser): Promise<void> {
    return this.signing.sign(visitId, user.id);
  }
}
