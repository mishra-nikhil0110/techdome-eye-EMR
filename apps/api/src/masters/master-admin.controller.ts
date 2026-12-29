import { Body, Controller, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import {
  createSaltSchema,
  saveComplaintSchema,
  saveMedicineSchema,
  saveRatesSchema,
  saveServiceSchema,
} from '@eye-emr/shared';
import type {
  AdminComplaint,
  AdminMedicine,
  AdminService,
  NamedItem,
  SaveComplaintInput,
  SaveMedicineInput,
  SaveRatesInput,
  SaveServiceInput,
  SessionUser,
} from '@eye-emr/shared';
import { CurrentUser, Roles } from '../auth/access.decorators';
import { idPipe } from '../common/validation/id-pipe';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe';
import { MasterAdminService } from './master-admin.service';

const complaintPipe = new ZodValidationPipe(saveComplaintSchema);
const medicinePipe = new ZodValidationPipe(saveMedicineSchema);
const servicePipe = new ZodValidationPipe(saveServiceSchema);

@Roles('ADMIN')
@Controller('masters')
export class MasterAdminController {
  constructor(@Inject(MasterAdminService) private readonly admin: MasterAdminService) {}

  @Get('complaints/all')
  listComplaints(): Promise<AdminComplaint[]> {
    return this.admin.listComplaints();
  }

  @Get('medicines/all')
  listMedicines(): Promise<AdminMedicine[]> {
    return this.admin.listMedicines();
  }

  @Get('services/all')
  listServices(): Promise<AdminService[]> {
    return this.admin.listServices();
  }

  @Post('salts')
  createSalt(
    @Body(new ZodValidationPipe(createSaltSchema)) { name }: { name: string },
    @CurrentUser() user: SessionUser,
  ): Promise<NamedItem> {
    return this.admin.createSalt(name, user.id);
  }

  @Roles('ADMIN', 'OPTOMETRIST')
  @Post('complaints')
  createComplaint(
    @Body(complaintPipe) input: SaveComplaintInput,
    @CurrentUser() user: SessionUser,
  ): Promise<AdminComplaint> {
    return this.admin.createComplaint(input, user.id);
  }

  @Put('complaints/:id')
  @HttpCode(204)
  updateComplaint(
    @Param('id', idPipe) id: string,
    @Body(complaintPipe) input: SaveComplaintInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.admin.updateComplaint(id, input, user.id);
  }

  @Post('medicines')
  createMedicine(
    @Body(medicinePipe) input: SaveMedicineInput,
    @CurrentUser() user: SessionUser,
  ): Promise<NamedItem> {
    return this.admin.createMedicine(input, user.id);
  }

  @Put('medicines/:id')
  @HttpCode(204)
  updateMedicine(
    @Param('id', idPipe) id: string,
    @Body(medicinePipe) input: SaveMedicineInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.admin.updateMedicine(id, input, user.id);
  }

  @Post('services')
  createService(
    @Body(servicePipe) input: SaveServiceInput,
    @CurrentUser() user: SessionUser,
  ): Promise<NamedItem> {
    return this.admin.createService(input, user.id);
  }

  @Put('services/:id')
  @HttpCode(204)
  updateService(
    @Param('id', idPipe) id: string,
    @Body(servicePipe) input: SaveServiceInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.admin.updateService(id, input, user.id);
  }

  @Put('services/:id/rates')
  @HttpCode(204)
  updateRates(
    @Param('id', idPipe) id: string,
    @Body(new ZodValidationPipe(saveRatesSchema)) input: SaveRatesInput,
    @CurrentUser() user: SessionUser,
  ): Promise<void> {
    return this.admin.updateRates(id, input, user.id);
  }
}
