import { Inject, Injectable } from '@nestjs/common';
import type { GlassRx, VisionReading, Workup } from '@eye-emr/shared';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { DatabaseContext } from '../database/database-context';
import {
  complaints,
  glassPrescriptions,
  iopReadings,
  visionReadings,
  visitComplaints,
} from '../database/schema';
import { toGlassRx, toGlassValues } from './glass-rx.mapper';
import type { IopRecord, NewComplaint, NewIop, OptometryRepository } from './optometry.repository';

@Injectable()
export class DrizzleOptometryRepository implements OptometryRepository {
  constructor(
    @Inject(DatabaseContext) private readonly database: DatabaseContext,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  listComplaints(visitId: string): Promise<Workup['complaints']> {
    return this.database.executor
      .select({
        id: visitComplaints.id,
        name: complaints.name,
        site: visitComplaints.site,
        durationValue: visitComplaints.durationValue,
        durationUnit: visitComplaints.durationUnit,
        startDate: visitComplaints.startDate,
      })
      .from(visitComplaints)
      .innerJoin(complaints, eq(complaints.id, visitComplaints.complaintId))
      .where(and(eq(visitComplaints.visitId, visitId), isNull(visitComplaints.deletedAt)))
      .orderBy(asc(visitComplaints.createdAt));
  }

  async addComplaint(complaint: NewComplaint, authorId: string): Promise<string | undefined> {
    const { duration, ...values } = complaint;
    const [row] = await this.database.executor
      .insert(visitComplaints)
      .values({
        ...values,
        durationValue: duration.value,
        durationUnit: duration.unit,
        createdBy: authorId,
        updatedBy: authorId,
      })
      .onConflictDoNothing()
      .returning({ id: visitComplaints.id });
    return row?.id;
  }

  async removeComplaint(visitId: string, id: string, authorId: string): Promise<boolean> {
    const rows = await this.database.executor
      .update(visitComplaints)
      .set(this.deletion(authorId))
      .where(
        and(
          eq(visitComplaints.id, id),
          eq(visitComplaints.visitId, visitId),
          isNull(visitComplaints.deletedAt),
        ),
      )
      .returning({ id: visitComplaints.id });
    return rows.length > 0;
  }

  listVision(visitId: string): Promise<VisionReading[]> {
    return this.database.executor
      .select({
        kind: visionReadings.kind,
        distanceRe: visionReadings.distanceRe,
        distanceLe: visionReadings.distanceLe,
        nearRe: visionReadings.nearRe,
        nearLe: visionReadings.nearLe,
        version: visionReadings.version,
      })
      .from(visionReadings)
      .where(eq(visionReadings.visitId, visitId));
  }

  async saveVision(
    visitId: string,
    { version, ...values }: VisionReading,
    authorId: string,
  ): Promise<number | undefined> {
    const { executor } = this.database;
    const rows =
      version === 0
        ? await executor
            .insert(visionReadings)
            .values({ ...values, visitId, createdBy: authorId, updatedBy: authorId })
            .onConflictDoNothing()
            .returning({ version: visionReadings.version })
        : await executor
            .update(visionReadings)
            .set({ ...values, ...this.revision(version, authorId) })
            .where(
              and(
                eq(visionReadings.visitId, visitId),
                eq(visionReadings.kind, values.kind),
                eq(visionReadings.version, version),
              ),
            )
            .returning({ version: visionReadings.version });
    return rows[0]?.version;
  }

  async findGlassRx(visitId: string): Promise<GlassRx | undefined> {
    const [row] = await this.database.executor
      .select()
      .from(glassPrescriptions)
      .where(eq(glassPrescriptions.visitId, visitId));
    return row && toGlassRx(row);
  }

  async saveGlassRx(visitId: string, rx: GlassRx, authorId: string): Promise<number | undefined> {
    const { executor } = this.database;
    const values = toGlassValues(rx);
    const rows =
      rx.version === 0
        ? await executor
            .insert(glassPrescriptions)
            .values({ ...values, visitId, createdBy: authorId, updatedBy: authorId })
            .onConflictDoNothing()
            .returning({ version: glassPrescriptions.version })
        : await executor
            .update(glassPrescriptions)
            .set({ ...values, ...this.revision(rx.version, authorId) })
            .where(
              and(
                eq(glassPrescriptions.visitId, visitId),
                eq(glassPrescriptions.version, rx.version),
              ),
            )
            .returning({ version: glassPrescriptions.version });
    return rows[0]?.version;
  }

  async listIop(visitId: string): Promise<IopRecord[]> {
    const rows = await this.database.executor
      .select({
        id: iopReadings.id,
        measuredAt: iopReadings.measuredAt,
        method: iopReadings.method,
        re: iopReadings.re,
        le: iopReadings.le,
        cctRe: iopReadings.cctRe,
        cctLe: iopReadings.cctLe,
      })
      .from(iopReadings)
      .where(and(eq(iopReadings.visitId, visitId), isNull(iopReadings.deletedAt)))
      .orderBy(asc(iopReadings.measuredAt), asc(iopReadings.createdAt));
    return rows.map((row) => ({ ...row, measuredAt: row.measuredAt.toISOString() }));
  }

  async addIop(reading: NewIop, authorId: string): Promise<string> {
    const [row] = await this.database.executor
      .insert(iopReadings)
      .values({ ...reading, createdBy: authorId, updatedBy: authorId })
      .returning({ id: iopReadings.id });
    if (!row) {
      throw new Error('The reading was not saved');
    }
    return row.id;
  }

  async removeIop(visitId: string, id: string, authorId: string): Promise<boolean> {
    const rows = await this.database.executor
      .update(iopReadings)
      .set(this.deletion(authorId))
      .where(
        and(
          eq(iopReadings.id, id),
          eq(iopReadings.visitId, visitId),
          isNull(iopReadings.deletedAt),
        ),
      )
      .returning({ id: iopReadings.id });
    return rows.length > 0;
  }

  private revision(version: number, authorId: string) {
    return { version: version + 1, updatedAt: this.clock.now(), updatedBy: authorId };
  }

  private deletion(authorId: string) {
    const now = this.clock.now();
    return { deletedAt: now, updatedAt: now, updatedBy: authorId };
  }
}
