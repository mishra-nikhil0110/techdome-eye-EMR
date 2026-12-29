import { Inject, Injectable } from '@nestjs/common';
import { priceLine } from '@eye-emr/shared';
import type { Bill, BookingStatus, VisitBilling } from '@eye-emr/shared';
import { and, asc, eq, exists, isNull, not } from 'drizzle-orm';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { violatesConstraint } from '../database/constraint-violation';
import { DatabaseContext } from '../database/database-context';
import {
  billLines,
  billPayments,
  bills,
  bookingServices,
  investigationOrders,
  services,
  surgeryAdvices,
  surgeryBookings,
} from '../database/schema';
import { netOf } from './bill-lines';
import type {
  BillingProgress,
  BillRecord,
  BillRepository,
  BookedPackage,
  DraftWrite,
  FinalAmounts,
  LineRecord,
  NewBill,
  UnbilledOrder,
} from './bill.repository';

@Injectable()
export class DrizzleBillRepository implements BillRepository {
  constructor(
    @Inject(DatabaseContext) private readonly database: DatabaseContext,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async create(bill: NewBill, authorId: string): Promise<string> {
    const [row] = await this.database.executor
      .insert(bills)
      .values({ ...bill, ...this.creation(authorId) })
      .returning({ id: bills.id });
    if (!row) {
      throw new Error('The bill was not created');
    }
    return row.id;
  }

  async find(id: string): Promise<BillRecord | undefined> {
    const [row] = await this.database.executor.select().from(bills).where(activeBill(id));
    return row && toBillRecord(row);
  }

  async lock(id: string): Promise<BillRecord | undefined> {
    const [row] = await this.database.executor
      .select()
      .from(bills)
      .where(activeBill(id))
      .for('update');
    return row && toBillRecord(row);
  }

  listByVisit(visitId: string): Promise<VisitBilling['bills']> {
    return this.database.executor
      .select({
        id: bills.id,
        number: bills.number,
        status: bills.status,
        netPaise: bills.netPaise,
      })
      .from(bills)
      .where(and(eq(bills.visitId, visitId), isNull(bills.deletedAt)))
      .orderBy(asc(bills.createdAt));
  }

  listLines(billId: string): Promise<LineRecord[]> {
    return this.database.executor
      .select({
        serviceId: billLines.serviceId,
        serviceCode: billLines.serviceCode,
        serviceName: billLines.serviceName,
        eye: billLines.eye,
        quantity: billLines.quantity,
        ratePaise: billLines.ratePaise,
        maxDiscountBps: billLines.maxDiscountBps,
        discountBps: billLines.discountBps,
        sourceOrderId: billLines.sourceOrderId,
        sourceBookingId: billLines.sourceBookingId,
      })
      .from(billLines)
      .where(and(eq(billLines.billId, billId), isNull(billLines.deletedAt)))
      .orderBy(asc(billLines.createdAt), asc(billLines.serviceName));
  }

  listPayments(billId: string): Promise<Bill['payments']> {
    return this.database.executor
      .select({
        payMode: billPayments.payMode,
        amountPaise: billPayments.amountPaise,
        reference: billPayments.reference,
      })
      .from(billPayments)
      .where(and(eq(billPayments.billId, billId), isNull(billPayments.deletedAt)))
      .orderBy(asc(billPayments.createdAt), asc(billPayments.payMode));
  }

  async saveDraft(write: DraftWrite, authorId: string): Promise<void> {
    const { bill, settings, after, payments } = write;
    const netPaise = netOf(after);
    await this.database.executor
      .update(bills)
      .set({
        ...settings,
        netPaise,
        payablePaise: netPaise,
        version: bill.version + 1,
        ...this.revision(authorId),
      })
      .where(eq(bills.id, bill.id));
    await this.saveLines(write, authorId);
    if (payments) {
      await this.replacePayments(bill.id, payments, authorId);
    }
  }

  async finalize(bill: BillRecord, amounts: FinalAmounts, authorId: string): Promise<void> {
    await this.database.executor
      .update(bills)
      .set({
        ...amounts,
        status: 'SAVED',
        savedAt: this.clock.now(),
        savedBy: authorId,
        version: bill.version + 1,
        ...this.revision(authorId),
      })
      .where(eq(bills.id, bill.id));
  }

  async discard(id: string, authorId: string): Promise<void> {
    const { executor } = this.database;
    const deletion = this.deletion(authorId);
    await executor
      .update(billLines)
      .set(deletion)
      .where(and(eq(billLines.billId, id), isNull(billLines.deletedAt)));
    await this.removePayments(id, authorId);
    await executor.update(bills).set(deletion).where(eq(bills.id, id));
  }

  listOrdersNot(progress: BillingProgress, visitId: string): Promise<UnbilledOrder[]> {
    return this.database.executor
      .select({
        orderId: investigationOrders.id,
        serviceId: investigationOrders.serviceId,
        serviceName: services.name,
        eye: investigationOrders.eye,
      })
      .from(investigationOrders)
      .innerJoin(services, eq(services.id, investigationOrders.serviceId))
      .where(
        and(
          eq(investigationOrders.visitId, visitId),
          isNull(investigationOrders.deletedAt),
          not(
            exists(
              this.selectBilledLines().where(
                and(eq(billLines.sourceOrderId, investigationOrders.id), this.isBilled(progress)),
              ),
            ),
          ),
        ),
      )
      .orderBy(asc(investigationOrders.createdAt));
  }

  async findPackageNot(
    progress: BillingProgress,
    visitId: string,
  ): Promise<BookedPackage | undefined> {
    const booking = await this.findUnbilledBooking(progress, visitId);
    if (!booking?.bedCategory) {
      return undefined;
    }
    const { bookingId, bedCategory, ...packageItem } = booking;
    return {
      bookingId,
      bedCategory,
      items: [packageItem, ...(await this.listBookedServices(bookingId))],
    };
  }

  async findBookingStatus(bookingId: string): Promise<BookingStatus | undefined> {
    const [booking] = await this.database.executor
      .select({ status: surgeryBookings.status })
      .from(surgeryBookings)
      .where(eq(surgeryBookings.id, bookingId));
    return booking?.status;
  }

  private selectBilledLines() {
    return this.database.executor
      .select({ id: billLines.id })
      .from(billLines)
      .innerJoin(bills, eq(bills.id, billLines.billId));
  }

  private isBilled(progress: BillingProgress) {
    const isActive = isNull(billLines.deletedAt);
    return progress === 'SAVED' ? and(isActive, eq(bills.status, 'SAVED')) : isActive;
  }

  private async findUnbilledBooking(progress: BillingProgress, visitId: string) {
    const [booking] = await this.database.executor
      .select({
        bookingId: surgeryBookings.id,
        bedCategory: surgeryBookings.bedCategory,
        serviceId: surgeryBookings.packageServiceId,
        serviceName: services.name,
        eye: surgeryBookings.eye,
        discountBps: surgeryBookings.discountBps,
      })
      .from(surgeryBookings)
      .innerJoin(surgeryAdvices, eq(surgeryAdvices.id, surgeryBookings.adviceId))
      .innerJoin(services, eq(services.id, surgeryBookings.packageServiceId))
      .where(
        and(
          eq(surgeryAdvices.visitId, visitId),
          eq(surgeryBookings.status, 'CONFIRMED'),
          not(
            exists(
              this.selectBilledLines().where(
                and(
                  eq(billLines.sourceBookingId, surgeryBookings.id),
                  eq(billLines.serviceId, surgeryBookings.packageServiceId),
                  this.isBilled(progress),
                ),
              ),
            ),
          ),
        ),
      );
    return booking;
  }

  private listBookedServices(bookingId: string) {
    return this.database.executor
      .select({
        serviceId: bookingServices.serviceId,
        serviceName: services.name,
        eye: bookingServices.eye,
        discountBps: bookingServices.discountBps,
      })
      .from(bookingServices)
      .innerJoin(services, eq(services.id, bookingServices.serviceId))
      .where(eq(bookingServices.bookingId, bookingId))
      .orderBy(asc(services.name));
  }

  private async saveLines(write: DraftWrite, authorId: string): Promise<void> {
    const { bill, before, after } = write;
    const keptIds = new Set(after.map((line) => line.serviceId));
    const existingIds = new Set(before.map((line) => line.serviceId));
    for (const line of before.filter(({ serviceId }) => !keptIds.has(serviceId))) {
      await this.database.executor
        .update(billLines)
        .set(this.deletion(authorId))
        .where(activeLine(bill.id, line.serviceId));
    }
    try {
      for (const line of after) {
        await this.saveLine(bill.id, line, existingIds.has(line.serviceId), authorId);
      }
    } catch (error) {
      const isTaken =
        violatesConstraint(error, 'bill_lines_order_unique') ||
        violatesConstraint(error, 'bill_lines_booking_unique');
      throw isTaken ? new AppError('CONFLICT', 'This is already on another bill') : error;
    }
  }

  private async saveLine(
    billId: string,
    line: LineRecord,
    isExisting: boolean,
    authorId: string,
  ): Promise<void> {
    const { discountPaise, netPaise } = priceLine(line);
    const values = { ...line, discountPaise, netPaise };
    if (isExisting) {
      await this.database.executor
        .update(billLines)
        .set({ ...values, ...this.revision(authorId) })
        .where(activeLine(billId, line.serviceId));
      return;
    }
    await this.database.executor
      .insert(billLines)
      .values({ ...values, billId, ...this.creation(authorId) });
  }

  private async replacePayments(
    billId: string,
    payments: NonNullable<DraftWrite['payments']>,
    authorId: string,
  ): Promise<void> {
    await this.removePayments(billId, authorId);
    if (payments.length > 0) {
      await this.database.executor
        .insert(billPayments)
        .values(payments.map((payment) => ({ ...payment, billId, ...this.creation(authorId) })));
    }
  }

  private async removePayments(billId: string, authorId: string): Promise<void> {
    await this.database.executor
      .update(billPayments)
      .set(this.deletion(authorId))
      .where(and(eq(billPayments.billId, billId), isNull(billPayments.deletedAt)));
  }

  private creation(authorId: string) {
    const now = this.clock.now();
    return { createdAt: now, createdBy: authorId, updatedAt: now, updatedBy: authorId };
  }

  private revision(authorId: string) {
    return { updatedAt: this.clock.now(), updatedBy: authorId };
  }

  private deletion(authorId: string) {
    return { deletedAt: this.clock.now(), ...this.revision(authorId) };
  }
}

const activeBill = (id: string) => and(eq(bills.id, id), isNull(bills.deletedAt));

const activeLine = (billId: string, serviceId: string) =>
  and(
    eq(billLines.billId, billId),
    eq(billLines.serviceId, serviceId),
    isNull(billLines.deletedAt),
  );

const toBillRecord = (row: typeof bills.$inferSelect): BillRecord => ({
  id: row.id,
  visitId: row.visitId,
  patientId: row.patientId,
  number: row.number,
  status: row.status,
  bedCategory: row.bedCategory,
  autoAdjustAdvance: row.autoAdjustAdvance,
  netPaise: row.netPaise,
  adjustedPaise: row.adjustedPaise,
  payablePaise: row.payablePaise,
  savedAt: row.savedAt?.toISOString() ?? null,
  version: row.version,
});
