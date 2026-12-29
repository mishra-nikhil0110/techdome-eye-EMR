import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import {
  createBillSchema,
  createReceiptSchema,
  saveBillSchema,
  updateBillSchema,
} from '@eye-emr/shared';
import type {
  Bill,
  CreateBillInput,
  CreateReceiptInput,
  PullResult,
  Receipt,
  SaveBillInput,
  SessionUser,
  UpdateBillInput,
  VisitBilling,
} from '@eye-emr/shared';
import { CurrentUser, Roles } from '../auth/access.decorators';
import { idPipe } from '../common/validation/id-pipe';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe';
import { BillDraftService } from './bill-draft.service';
import { BillReader } from './bill-reader.service';
import { BillSavingService } from './bill-saving.service';
import { ReceiptService } from './receipt.service';

@Roles('BILLING')
@Controller()
export class BillingController {
  constructor(
    @Inject(BillReader) private readonly reader: BillReader,
    @Inject(BillDraftService) private readonly drafts: BillDraftService,
    @Inject(BillSavingService) private readonly saving: BillSavingService,
    @Inject(ReceiptService) private readonly receipts: ReceiptService,
  ) {}

  @Roles('BILLING', 'FRONT_OFFICE')
  @Post('receipts')
  createReceipt(
    @Body(new ZodValidationPipe(createReceiptSchema)) input: CreateReceiptInput,
    @CurrentUser() user: SessionUser,
  ): Promise<Receipt> {
    return this.receipts.create(input, user.id);
  }

  @Get('visits/:visitId/billing')
  getVisitBilling(@Param('visitId', idPipe) visitId: string): Promise<VisitBilling> {
    return this.reader.getVisitBilling(visitId);
  }

  @Post('bills')
  create(
    @Body(new ZodValidationPipe(createBillSchema)) input: CreateBillInput,
    @CurrentUser() user: SessionUser,
  ): Promise<Bill> {
    return this.drafts.create(input, user.id);
  }

  @Get('bills/:id')
  get(@Param('id', idPipe) id: string): Promise<Bill> {
    return this.reader.get(id);
  }

  @Put('bills/:id')
  update(
    @Param('id', idPipe) id: string,
    @Body(new ZodValidationPipe(updateBillSchema)) input: UpdateBillInput,
    @CurrentUser() user: SessionUser,
  ): Promise<Bill> {
    return this.drafts.update(id, input, user.id);
  }

  @Delete('bills/:id')
  @HttpCode(204)
  discard(@Param('id', idPipe) id: string, @CurrentUser() user: SessionUser): Promise<void> {
    return this.drafts.discard(id, user.id);
  }

  @Post('bills/:id/investigations')
  @HttpCode(200)
  pullOrders(
    @Param('id', idPipe) id: string,
    @CurrentUser() user: SessionUser,
  ): Promise<PullResult> {
    return this.drafts.pullOrders(id, user.id);
  }

  @Post('bills/:id/package')
  @HttpCode(200)
  pullPackage(
    @Param('id', idPipe) id: string,
    @CurrentUser() user: SessionUser,
  ): Promise<PullResult> {
    return this.drafts.pullPackage(id, user.id);
  }

  @Post('bills/:id/save')
  @HttpCode(200)
  save(
    @Param('id', idPipe) id: string,
    @Body(new ZodValidationPipe(saveBillSchema)) input: SaveBillInput,
    @CurrentUser() user: SessionUser,
  ): Promise<Bill> {
    return this.saving.save(id, input, user.id);
  }
}
