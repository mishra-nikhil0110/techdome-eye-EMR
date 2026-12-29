import { Module } from '@nestjs/common';
import { MastersModule } from '../masters/masters.module';
import { PatientsModule } from '../patients/patients.module';
import { VisitsModule } from '../visits/visits.module';
import { BillDraftService } from './bill-draft.service';
import { BillLock } from './bill-lock.service';
import { BillReader } from './bill-reader.service';
import { BillSavingService } from './bill-saving.service';
import { BILL_REPOSITORY } from './bill.repository';
import { BillingController } from './billing.controller';
import { DrizzleBillRepository } from './drizzle-bill.repository';
import { DrizzleReceiptRepository, DrizzleSeriesRepository } from './drizzle-receipt.repository';
import { RECEIPT_REPOSITORY, SERIES_REPOSITORY } from './receipt.repository';
import { ReceiptService } from './receipt.service';
import { SeriesService } from './series.service';

@Module({
  imports: [MastersModule, PatientsModule, VisitsModule],
  controllers: [BillingController],
  providers: [
    BillDraftService,
    BillLock,
    BillReader,
    BillSavingService,
    ReceiptService,
    SeriesService,
    { provide: BILL_REPOSITORY, useClass: DrizzleBillRepository },
    { provide: RECEIPT_REPOSITORY, useClass: DrizzleReceiptRepository },
    { provide: SERIES_REPOSITORY, useClass: DrizzleSeriesRepository },
  ],
  exports: [BillReader],
})
export class BillingModule {}
