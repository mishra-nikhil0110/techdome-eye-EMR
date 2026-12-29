import { Body, Controller, Delete, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import { addAllergySchema, addHistorySchema, noKnownAllergiesSchema } from '@eye-emr/shared';
import type {
  AddAllergyInput,
  AddHistoryInput,
  NoKnownAllergiesInput,
  SessionUser,
} from '@eye-emr/shared';
import { CurrentUser, Roles } from '../auth/access.decorators';
import { idPipe } from '../common/validation/id-pipe';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe';
import { MedicalRecordService } from './medical-record.service';

@Roles('OPTOMETRIST', 'DOCTOR')
@Controller('patients/:patientId')
export class MedicalRecordController {
  constructor(@Inject(MedicalRecordService) private readonly records: MedicalRecordService) {}

  @Post('allergies')
  @HttpCode(204)
  addAllergy(
    @Param('patientId', idPipe) patientId: string,
    @Body(new ZodValidationPipe(addAllergySchema)) input: AddAllergyInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.records.addAllergy(patientId, input, user.id);
  }

  @Delete('allergies/:id')
  @HttpCode(204)
  removeAllergy(
    @Param('patientId', idPipe) patientId: string,
    @Param('id', idPipe) id: string,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.records.removeAllergy(patientId, id, user.id);
  }

  @Put('no-known-allergies')
  @HttpCode(204)
  setNoKnownAllergies(
    @Param('patientId', idPipe) patientId: string,
    @Body(new ZodValidationPipe(noKnownAllergiesSchema)) { value }: NoKnownAllergiesInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.records.setNoKnownAllergies(patientId, value, user.id);
  }

  @Post('history')
  @HttpCode(204)
  addHistory(
    @Param('patientId', idPipe) patientId: string,
    @Body(new ZodValidationPipe(addHistorySchema)) input: AddHistoryInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.records.addHistory(patientId, input, user.id);
  }

  @Delete('history/:id')
  @HttpCode(204)
  removeHistory(
    @Param('patientId', idPipe) patientId: string,
    @Param('id', idPipe) id: string,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.records.removeHistory(patientId, id, user.id);
  }
}
