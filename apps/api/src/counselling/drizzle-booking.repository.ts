import { Inject, Injectable } from '@nestjs/common';
import type { CounsellingDashboard, OtSlot } from '@eye-emr/shared';
import { and, asc, desc, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { violatesConstraint } from '../database/constraint-violation';
import { DatabaseContext } from '../database/database-context';
import {
  billLines,
  bookingServices,
  holidays,
  otSlots,
  patients,
  services,
  surgeryAdvices,
  surgeryBookings,
  users,
  visits,
} from '../database/schema';
import type {
  AdviceRecord,
  BookedService,
  BookingRecord,
  BookingRepository,
  BookingWrite,
  CounsellingRecord,
} from './booking.repository';
import { toBookingRecord, toShortTime } from './booking.mapper';

const COUNSELLED_PATIENT = {
  visitId: visits.id,
  patientName: sql<string>`${patients.firstName} || ' ' || ${patients.lastName}`,
  uhid: patients.uhid,
  packageName: services.name,
  eye: surgeryBookings.eye,
  status: surgeryBookings.status,
};

@Injectable()
export class DrizzleBookingRepository implements BookingRepository {
  constructor(
    @Inject(DatabaseContext) private readonly database: DatabaseContext,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async findAdvice(visitId: string): Promise<AdviceRecord | undefined> {
    const [advice] = await this.database.executor
      .select({
        id: surgeryAdvices.id,
        packageServiceId: surgeryAdvices.packageServiceId,
        eye: surgeryAdvices.eye,
        doctorId: visits.doctorId,
      })
      .from(surgeryAdvices)
      .innerJoin(visits, eq(visits.id, surgeryAdvices.visitId))
      .where(and(eq(surgeryAdvices.visitId, visitId), isNull(surgeryAdvices.deletedAt)));
    return advice;
  }

  async findBooking(adviceId: string): Promise<BookingRecord | undefined> {
    const [row] = await this.database.executor
      .select()
      .from(surgeryBookings)
      .where(eq(surgeryBookings.adviceId, adviceId))
      .orderBy(desc(surgeryBookings.createdAt))
      .limit(1);
    return row && toBookingRecord(row, (await this.listServices([row.id])).get(row.id) ?? []);
  }

  async save(write: BookingWrite, authorId: string): Promise<string> {
    try {
      const id = write.current
        ? await this.update(write.current, write, authorId)
        : await this.create(write, authorId);
      if (write.services) {
        await this.replaceServices(id, write.services);
      }
      return id;
    } catch (error) {
      if (violatesConstraint(error, 'surgery_bookings_slot_unique')) {
        throw new AppError('CONFLICT', 'Someone else just took this slot. Choose another one.');
      }
      throw error;
    }
  }

  async isBilled(bookingId: string): Promise<boolean> {
    const rows = await this.database.executor
      .select({ id: billLines.id })
      .from(billLines)
      .where(and(eq(billLines.sourceBookingId, bookingId), isNull(billLines.deletedAt)))
      .limit(1);
    return rows.length > 0;
  }

  async listHolidays(): Promise<ReadonlySet<string>> {
    const rows = await this.database.executor.select({ day: holidays.day }).from(holidays);
    return new Set(rows.map((row) => row.day));
  }

  async listSlots(date: string): Promise<OtSlot[]> {
    const rows = await this.database.executor
      .select({
        theatre: otSlots.theatre,
        startTime: otSlots.startTime,
        bookingId: surgeryBookings.id,
      })
      .from(otSlots)
      .leftJoin(
        surgeryBookings,
        and(
          eq(surgeryBookings.theatre, otSlots.theatre),
          eq(surgeryBookings.slotStart, otSlots.startTime),
          eq(surgeryBookings.surgeryDate, date),
          eq(surgeryBookings.status, 'CONFIRMED'),
        ),
      )
      .orderBy(asc(otSlots.theatre), asc(otSlots.startTime));
    return rows.map(({ theatre, startTime, bookingId }) => ({
      theatre,
      startTime: toShortTime(startTime),
      isTaken: bookingId !== null,
    }));
  }

  async listChangedSince(instant: Date): Promise<CounsellingRecord[]> {
    const rows = await this.selectBookings(
      gte(surgeryBookings.updatedAt, instant),
      desc(surgeryBookings.updatedAt),
    );
    const booked = await this.listServices(rows.map((row) => row.bookingId));
    return rows.map((row) => ({
      ...toPatient(row),
      packageServiceId: row.packageServiceId,
      bedCategory: row.bedCategory,
      discountBps: row.discountBps,
      services: booked.get(row.bookingId) ?? [],
    }));
  }

  async listFollowUpsDue(today: string): Promise<CounsellingDashboard['followUps']> {
    const rows = await this.selectBookings(
      and(
        inArray(surgeryBookings.status, ['PENDING', 'POSTPONED']),
        lte(surgeryBookings.followUpDate, today),
      ),
      asc(surgeryBookings.followUpDate),
    );
    return rows.flatMap((row) =>
      row.followUpDate ? [{ ...toPatient(row), followUpDate: row.followUpDate }] : [],
    );
  }

  async listOperations(from: string): Promise<CounsellingDashboard['otList']> {
    const rows = await this.selectBookings(
      and(eq(surgeryBookings.status, 'CONFIRMED'), gte(surgeryBookings.surgeryDate, from)),
      asc(surgeryBookings.surgeryDate),
      asc(surgeryBookings.theatre),
      asc(surgeryBookings.slotStart),
    );
    return rows.flatMap((row) => {
      const { surgeryDate, theatre, slotStart, surgeonName } = row;
      return surgeryDate && theatre && slotStart && surgeonName
        ? [
            {
              ...toPatient(row),
              surgeryDate,
              theatre,
              slotStart: toShortTime(slotStart),
              surgeonName,
            },
          ]
        : [];
    });
  }

  private selectBookings(condition: SQL | undefined, ...order: readonly SQL[]) {
    return this.database.executor
      .select({
        ...COUNSELLED_PATIENT,
        bookingId: surgeryBookings.id,
        packageServiceId: surgeryBookings.packageServiceId,
        bedCategory: surgeryBookings.bedCategory,
        discountBps: surgeryBookings.discountBps,
        followUpDate: surgeryBookings.followUpDate,
        surgeryDate: surgeryBookings.surgeryDate,
        theatre: surgeryBookings.theatre,
        slotStart: surgeryBookings.slotStart,
        surgeonName: users.displayName,
      })
      .from(surgeryBookings)
      .innerJoin(surgeryAdvices, eq(surgeryAdvices.id, surgeryBookings.adviceId))
      .innerJoin(visits, eq(visits.id, surgeryAdvices.visitId))
      .innerJoin(patients, eq(patients.id, visits.patientId))
      .innerJoin(services, eq(services.id, surgeryBookings.packageServiceId))
      .leftJoin(users, eq(users.id, surgeryBookings.surgeonId))
      .where(condition)
      .orderBy(...order);
  }

  private async listServices(
    bookingIds: readonly string[],
  ): Promise<ReadonlyMap<string, readonly BookedService[]>> {
    const rows = await this.database.executor
      .select({
        bookingId: bookingServices.bookingId,
        serviceId: bookingServices.serviceId,
        eye: bookingServices.eye,
        discountBps: bookingServices.discountBps,
      })
      .from(bookingServices)
      .where(inArray(bookingServices.bookingId, [...bookingIds]));
    return new Map(
      bookingIds.map((id) => [
        id,
        rows
          .filter((row) => row.bookingId === id)
          .map(({ serviceId, eye, discountBps }) => ({ serviceId, eye, discountBps })),
      ]),
    );
  }

  private async create({ advice, changes }: BookingWrite, authorId: string): Promise<string> {
    const now = this.clock.now();
    const [row] = await this.database.executor
      .insert(surgeryBookings)
      .values({
        adviceId: advice.id,
        packageServiceId: advice.packageServiceId,
        eye: advice.eye,
        ...changes,
        createdAt: now,
        createdBy: authorId,
        updatedAt: now,
        updatedBy: authorId,
      })
      .returning({ id: surgeryBookings.id });
    if (!row) {
      throw new Error('The booking was not saved');
    }
    return row.id;
  }

  private async update(
    { id, version }: BookingRecord,
    { changes }: BookingWrite,
    authorId: string,
  ): Promise<string> {
    await this.database.executor
      .update(surgeryBookings)
      .set({
        ...changes,
        version: version + 1,
        updatedAt: this.clock.now(),
        updatedBy: authorId,
      })
      .where(eq(surgeryBookings.id, id));
    return id;
  }

  private async replaceServices(
    bookingId: string,
    items: NonNullable<BookingWrite['services']>,
  ): Promise<void> {
    const { executor } = this.database;
    await executor.delete(bookingServices).where(eq(bookingServices.bookingId, bookingId));
    if (items.length > 0) {
      await executor.insert(bookingServices).values(items.map((item) => ({ ...item, bookingId })));
    }
  }
}

type CounselledPatient = Omit<CounsellingDashboard['followUps'][number], 'followUpDate'>;

const toPatient = (row: CounselledPatient): CounselledPatient => ({
  visitId: row.visitId,
  patientName: row.patientName,
  uhid: row.uhid,
  packageName: row.packageName,
  eye: row.eye,
  status: row.status,
});
