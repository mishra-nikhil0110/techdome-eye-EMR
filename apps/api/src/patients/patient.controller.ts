import { Body, Controller, HttpCode, Inject, Post } from '@nestjs/common';
import { patientSearchSchema, registerPatientSchema } from '@eye-emr/shared';
import type {
  Patient,
  PatientSearch,
  RegisterPatientInput,
  RegistrationResult,
  SessionUser,
} from '@eye-emr/shared';
import { CurrentUser, Roles } from '../auth/access.decorators';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe';
import { PatientService } from './patient.service';

@Controller('patients')
export class PatientController {
  constructor(@Inject(PatientService) private readonly patientService: PatientService) {}

  @Roles('FRONT_OFFICE')
  @Post()
  @HttpCode(200)
  register(
    @Body(new ZodValidationPipe(registerPatientSchema)) input: RegisterPatientInput,
    @CurrentUser() user: SessionUser,
  ): Promise<RegistrationResult> {
    return this.patientService.register(input, user.id);
  }

  @Roles('FRONT_OFFICE', 'DOCTOR', 'BILLING', 'COUNSELOR')
  @Post('search')
  @HttpCode(200)
  search(
    @Body(new ZodValidationPipe(patientSearchSchema)) search: PatientSearch,
  ): Promise<Patient[]> {
    return this.patientService.search(search);
  }
}
