import { Inject, Injectable } from '@nestjs/common';
import type { Overview, QueueEntry, Visit } from '@eye-emr/shared';
import { and, asc, desc, eq, gte, lt, ne, or, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { DatabaseContext } from '../database/database-context';
import { patients, users, visits, visitStageEvents } from '../database/schema';
import type {
  LockedVisit,
  NewVisit,
  QueuePeriod,
  ReviewPlan,
  StageChange,
  VisitCreation,
  VisitOutcome,
  VisitRepository,
} from './visit.repository';

const RECENT_VISITS = 10;

@Injectable()
export class DrizzleVisitRepository implements VisitRepository {
  constructor(@Inject(DatabaseContext) private readonly database: DatabaseContext) {}

  async createIfAbsent({ authorId, ...visit }: NewVisit): Promise<string | undefined> {
    const [created] = await this.database.executor
      .insert(visits)
      .values({ ...visit, createdBy: authorId, updatedBy: authorId })
      .onConflictDoNothing({ target: [visits.patientId, visits.visitDate] })
      .returning({ id: visits.id });
    return created?.id;
  }

  async lock(id: string): Promise<LockedVisit | undefined> {
    const [visit] = await this.database.executor
      .select({
        id: visits.id,
        patientId: visits.patientId,
        doctorId: visits.doctorId,
        visitDate: visits.visitDate,
        stage: visits.stage,
        signedAt: visits.signedAt,
      })
      .from(visits)
      .where(eq(visits.id, id))
      .for('update');
    return visit;
  }

  async setStage({ visitId, stage, enteredAt, enteredBy }: StageChange): Promise<void> {
    await this.database.executor
      .update(visits)
      .set({ stage, updatedAt: enteredAt, updatedBy: enteredBy })
      .where(eq(visits.id, visitId));
  }

  async findOutcome(id: string): Promise<VisitOutcome | undefined> {
    const [row] = await this.database.executor
      .select({
        value: visits.reviewValue,
        unit: visits.reviewUnit,
        date: visits.reviewDate,
        signedAt: visits.signedAt,
        signedBy: users.displayName,
      })
      .from(visits)
      .leftJoin(users, eq(users.id, visits.signedBy))
      .where(eq(visits.id, id));
    return row && toOutcome(row);
  }

  async saveReview(id: string, review: ReviewPlan, authorId: string, at: Date): Promise<void> {
    await this.database.executor
      .update(visits)
      .set({ ...toReviewValues(review), updatedAt: at, updatedBy: authorId })
      .where(eq(visits.id, id));
  }

  async sign(change: StageChange, review: ReviewPlan): Promise<void> {
    const { visitId, stage, enteredAt, enteredBy } = change;
    await this.database.executor
      .update(visits)
      .set({
        ...toReviewValues(review),
        stage,
        signedAt: enteredAt,
        signedBy: enteredBy,
        updatedAt: enteredAt,
        updatedBy: enteredBy,
      })
      .where(eq(visits.id, visitId));
  }

  findByPatientAndDate(patientId: string, visitDate: string): Promise<Visit | undefined> {
    return this.findOne(and(eq(visits.patientId, patientId), eq(visits.visitDate, visitDate)));
  }

  findById(id: string): Promise<Visit | undefined> {
    return this.findOne(eq(visits.id, id));
  }

  async findCreation(id: string): Promise<VisitCreation | undefined> {
    const [creation] = await this.database.executor
      .select({ createdAt: visits.createdAt, createdBy: users.displayName })
      .from(visits)
      .innerJoin(users, eq(users.id, visits.createdBy))
      .where(eq(visits.id, id));
    return creation;
  }

  async recordStage(change: StageChange): Promise<void> {
    await this.database.executor.insert(visitStageEvents).values(change);
  }

  async listJourney(id: string): Promise<Overview['journey']> {
    const events = await this.database.executor
      .select({
        stage: visitStageEvents.stage,
        enteredAt: visitStageEvents.enteredAt,
        enteredBy: users.displayName,
      })
      .from(visitStageEvents)
      .innerJoin(users, eq(users.id, visitStageEvents.enteredBy))
      .where(eq(visitStageEvents.visitId, id))
      .orderBy(asc(visitStageEvents.enteredAt));
    return events.map((event) => ({ ...event, enteredAt: event.enteredAt.toISOString() }));
  }

  async listQueue(period: QueuePeriod): Promise<QueueEntry[]> {
    const { executor } = this.database;
    const isQueued = queuedIn(period);
    const latest = executor
      .select({
        visitId: visitStageEvents.visitId,
        enteredAt: sql`max(${visitStageEvents.enteredAt})`
          .mapWith(visitStageEvents.enteredAt)
          .as('entered_at'),
      })
      .from(visitStageEvents)
      .innerJoin(visits, eq(visits.id, visitStageEvents.visitId))
      .where(isQueued)
      .groupBy(visitStageEvents.visitId)
      .as('latest');
    const rows = await executor
      .select({
        visitId: visits.id,
        patientName: sql<string>`${patients.firstName} || ' ' || ${patients.lastName}`,
        uhid: patients.uhid,
        doctorName: users.displayName,
        visitDate: visits.visitDate,
        stage: visits.stage,
        stageEnteredAt: latest.enteredAt,
      })
      .from(visits)
      .innerJoin(patients, eq(patients.id, visits.patientId))
      .innerJoin(users, eq(users.id, visits.doctorId))
      .innerJoin(latest, eq(latest.visitId, visits.id))
      .where(isQueued)
      .orderBy(asc(latest.enteredAt));
    return rows.map((row) => ({ ...row, stageEnteredAt: row.stageEnteredAt.toISOString() }));
  }

  listByPatient(patientId: string): Promise<Visit[]> {
    return this.findMany(eq(visits.patientId, patientId));
  }

  private async findOne(condition: SQL | undefined): Promise<Visit | undefined> {
    const [visit] = await this.findMany(condition);
    return visit;
  }

  private async findMany(condition: SQL | undefined): Promise<Visit[]> {
    const rows = await this.database.executor
      .select({
        id: visits.id,
        patientId: visits.patientId,
        doctorName: users.displayName,
        visitDate: visits.visitDate,
        stage: visits.stage,
        signedAt: visits.signedAt,
      })
      .from(visits)
      .innerJoin(users, eq(users.id, visits.doctorId))
      .where(condition)
      .orderBy(desc(visits.visitDate))
      .limit(RECENT_VISITS);
    return rows.map((row) => ({ ...row, signedAt: row.signedAt?.toISOString() ?? null }));
  }
}

const queuedIn = ({ today, unfinishedSince }: QueuePeriod): SQL | undefined =>
  or(
    eq(visits.visitDate, today),
    and(
      gte(visits.visitDate, unfinishedSince),
      lt(visits.visitDate, today),
      ne(visits.stage, 'DONE'),
    ),
  );

interface OutcomeRow {
  readonly value: number | null;
  readonly unit: ReviewPlan['unit'] | null;
  readonly date: string | null;
  readonly signedAt: Date | null;
  readonly signedBy: string | null;
}

const toOutcome = ({ value, unit, date, signedAt, signedBy }: OutcomeRow): VisitOutcome => ({
  review: value && unit && date ? { value, unit, date } : undefined,
  signature: signedAt && signedBy ? { signedAt: signedAt.toISOString(), signedBy } : null,
});

const toReviewValues = ({ value, unit, date }: ReviewPlan) => ({
  reviewValue: value,
  reviewUnit: unit,
  reviewDate: date,
});
