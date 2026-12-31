import type {
  Consultation,
  Overview,
  QueueEntry,
  QueueStage,
  ReviewInput,
  Visit,
} from '@eye-emr/shared';

export const VISIT_REPOSITORY = Symbol('VISIT_REPOSITORY');

export interface NewVisit {
  readonly patientId: string;
  readonly doctorId: string;
  readonly visitDate: string;
  readonly createdAt: Date;
  readonly authorId: string;
}

export interface StageChange {
  readonly visitId: string;
  readonly stage: QueueStage;
  readonly enteredAt: Date;
  readonly enteredBy: string;
}

export interface VisitCreation {
  readonly createdAt: Date;
  readonly createdBy: string;
}

export interface LockedVisit {
  readonly id: string;
  readonly patientId: string;
  readonly doctorId: string;
  readonly visitDate: string;
  readonly stage: QueueStage;
  readonly signedAt: Date | null;
}

export interface ReviewPlan extends ReviewInput {
  readonly date: string;
}

export interface VisitOutcome {
  readonly review: ReviewPlan | undefined;
  readonly signature: Consultation['signature'];
}

export interface QueuePeriod {
  readonly today: string;
  readonly unfinishedSince: string;
}

export interface VisitRepository {
  findOutcome(id: string): Promise<VisitOutcome | undefined>;
  saveReview(id: string, review: ReviewPlan, authorId: string, at: Date): Promise<void>;
  sign(change: StageChange, review: ReviewPlan): Promise<void>;
  lock(id: string): Promise<LockedVisit | undefined>;
  setStage(change: StageChange): Promise<void>;
  createIfAbsent(visit: NewVisit): Promise<string | undefined>;
  findByPatientAndDate(patientId: string, visitDate: string): Promise<Visit | undefined>;
  listByPatient(patientId: string): Promise<Visit[]>;
  findById(id: string): Promise<Visit | undefined>;
  findCreation(id: string): Promise<VisitCreation | undefined>;
  recordStage(change: StageChange): Promise<void>;
  listJourney(id: string): Promise<Overview['journey']>;
  listQueue(period: QueuePeriod): Promise<QueueEntry[]>;
}
