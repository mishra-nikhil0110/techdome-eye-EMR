import { Controller, Get, Inject, Query, Res } from '@nestjs/common';
import {
  historySearchSchema,
  masterSearchSchema,
  ROLES,
  serviceSearchSchema,
} from '@eye-emr/shared';
import type {
  ClinicalItem,
  DiagnosisItem,
  HistorySearch,
  MasterSearch,
  MedicineItem,
  NamedItem,
  ServiceItem,
  ServiceSearch,
} from '@eye-emr/shared';
import type { Response } from 'express';
import { Roles } from '../auth/access.decorators';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe';
import type { CachedRead } from './master-cache';
import { MasterService } from './master.service';

const searchPipe = new ZodValidationPipe(masterSearchSchema);

@Roles(...ROLES)
@Controller('masters')
export class MasterController {
  constructor(@Inject(MasterService) private readonly masterService: MasterService) {}

  @Get('complaints')
  async complaints(
    @Query(searchPipe) { q }: MasterSearch,
    @Res({ passthrough: true }) response: Response,
  ): Promise<readonly ClinicalItem[]> {
    return respond(response, await this.masterService.searchComplaints(q));
  }

  @Get('salts')
  async salts(
    @Query(searchPipe) { q }: MasterSearch,
    @Res({ passthrough: true }) response: Response,
  ): Promise<readonly NamedItem[]> {
    return respond(response, await this.masterService.searchSalts(q));
  }

  @Get('diagnoses')
  async diagnoses(
    @Query(searchPipe) { q }: MasterSearch,
    @Res({ passthrough: true }) response: Response,
  ): Promise<readonly DiagnosisItem[]> {
    return respond(response, await this.masterService.searchDiagnoses(q));
  }

  @Get('medicines')
  async medicines(
    @Query(searchPipe) { q }: MasterSearch,
    @Res({ passthrough: true }) response: Response,
  ): Promise<readonly MedicineItem[]> {
    return respond(response, await this.masterService.searchMedicines(q));
  }

  @Get('services')
  async services(
    @Query(new ZodValidationPipe(serviceSearchSchema)) search: ServiceSearch,
    @Res({ passthrough: true }) response: Response,
  ): Promise<readonly ServiceItem[]> {
    return respond(response, await this.masterService.searchServices(search));
  }

  @Get('history-conditions')
  async historyConditions(
    @Query(new ZodValidationPipe(historySearchSchema)) search: HistorySearch,
    @Res({ passthrough: true }) response: Response,
  ): Promise<readonly NamedItem[]> {
    return respond(response, await this.masterService.searchHistory(search));
  }
}

function respond<T>(response: Response, { value, status }: CachedRead<T>): T {
  response.setHeader('X-Cache', status);
  return value;
}
