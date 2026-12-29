import type { Overview, QueueEntry, QueueStage, Visit } from '@eye-emr/shared';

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
  readonly visitDate: string;
  readonly stage: QueueStage;
  readonly signedAt: Date | null;
}

export interface VisitRepository {
  lock(id: string): Promise<LockedVisit | undefined>;
  setStage(change: StageChange): Promise<void>;
  createIfAbsent(visit: NewVisit): Promise<string | undefined>;
  findByPatientAndDate(patientId: string, visitDate: string): Promise<Visit | undefined>;
  findById(id: string): Promise<Visit | undefined>;
  findCreation(id: string): Promise<VisitCreation | undefined>;
  recordStage(change: StageChange): Promise<void>;
  listJourney(id: string): Promise<Overview['journey']>;
  listQueue(visitDate: string): Promise<QueueEntry[]>;
}
