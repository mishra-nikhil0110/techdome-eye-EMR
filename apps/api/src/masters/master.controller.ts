import { Controller, Get, Inject, Query, Res } from '@nestjs/common';
import { historySearchSchema, masterSearchSchema, ROLES } from '@eye-emr/shared';
import type { ClinicalItem, HistorySearch, MasterSearch, NamedItem } from '@eye-emr/shared';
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
