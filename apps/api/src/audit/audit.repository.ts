export const AUDIT_REPOSITORY = Symbol('AUDIT_REPOSITORY');

export interface AuditEntry {
  readonly entity: string;
  readonly entityId: string;
  readonly action: string;
  readonly before?: object;
  readonly after?: object;
  readonly userId: string;
  readonly at: Date;
}

export interface AuditRepository {
  record(entry: AuditEntry): Promise<void>;
}
