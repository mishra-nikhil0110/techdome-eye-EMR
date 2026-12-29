import { Inject, Injectable } from '@nestjs/common';
import { sumPaise } from '@eye-emr/shared';
import type { AdvanceBalance, AdvanceUse, CreateReceiptInput, Receipt } from '@eye-emr/shared';
import { and, asc, eq, gt, sql } from 'drizzle-orm';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { DatabaseContext } from '../database/database-context';
import { advanceReceipts, receiptAdjustments, seriesCounters } from '../database/schema';
import type { ReceiptRepository, SeriesRepository } from './receipt.repository';

@Injectable()
export class DrizzleSeriesRepository implements SeriesRepository {
  constructor(@Inject(DatabaseContext) private readonly database: DatabaseContext) {}

  async next(series: string, financialYear: string): Promise<number> {
    const [counter] = await this.database.executor
      .insert(seriesCounters)
      .values({ series, financialYear, lastValue: 1 })
      .onConflictDoUpdate({
        target: [seriesCounters.series, seriesCounters.financialYear],
        set: { lastValue: sql`${seriesCounters.lastValue} + 1` },
      })
      .returning({ value: seriesCounters.lastValue });
    if (!counter) {
      throw new Error('The next number could not be assigned');
    }
    return counter.value;
  }
}

@Injectable()
export class DrizzleReceiptRepository implements ReceiptRepository {
  constructor(
    @Inject(DatabaseContext) private readonly database: DatabaseContext,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async create(input: CreateReceiptInput, number: string, authorId: string): Promise<Receipt> {
    const now = this.clock.now();
    const [row] = await this.database.executor
      .insert(advanceReceipts)
      .values({
        ...input,
        number,
        availablePaise: input.amountPaise,
        createdAt: now,
        createdBy: authorId,
        updatedAt: now,
        updatedBy: authorId,
      })
      .returning();
    if (!row) {
      throw new Error('The receipt was not saved');
    }
    return toReceipt(row);
  }

  async listByPatient(patientId: string): Promise<Receipt[]> {
    const rows = await this.database.executor
      .select()
      .from(advanceReceipts)
      .where(eq(advanceReceipts.patientId, patientId))
      .orderBy(asc(advanceReceipts.createdAt));
    return rows.map(toReceipt);
  }

  async sumAvailable(patientId: string): Promise<number> {
    const receipts = await this.listByPatient(patientId);
    return sumPaise(receipts.map((receipt) => receipt.availablePaise));
  }

  lockAvailable(patientId: string): Promise<AdvanceBalance[]> {
    return this.database.executor
      .select({ id: advanceReceipts.id, availablePaise: advanceReceipts.availablePaise })
      .from(advanceReceipts)
      .where(and(eq(advanceReceipts.patientId, patientId), gt(advanceReceipts.availablePaise, 0)))
      .orderBy(asc(advanceReceipts.createdAt), asc(advanceReceipts.id))
      .for('update');
  }

  async use(billId: string, uses: readonly AdvanceUse[], authorId: string): Promise<void> {
    const now = this.clock.now();
    for (const { receiptId, amountPaise } of uses) {
      await this.database.executor
        .update(advanceReceipts)
        .set({
          availablePaise: sql`${advanceReceipts.availablePaise} - ${amountPaise}`,
          updatedAt: now,
          updatedBy: authorId,
        })
        .where(eq(advanceReceipts.id, receiptId));
      await this.database.executor
        .insert(receiptAdjustments)
        .values({ billId, receiptId, amountPaise, createdAt: now });
    }
  }
}

const toReceipt = (row: typeof advanceReceipts.$inferSelect): Receipt => ({
  id: row.id,
  number: row.number,
  amountPaise: row.amountPaise,
  availablePaise: row.availablePaise,
  payMode: row.payMode,
  createdAt: row.createdAt.toISOString(),
});
