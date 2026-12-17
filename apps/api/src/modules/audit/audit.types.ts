import { type AuditJsonValue } from './audit-json';
import { type AuditAction } from './audit.constants';

/** What a caller reports. `before` and `after` can be any value; secrets are stripped on write. */
export type AuditEntry = {
  organizationId: string;
  branchId?: string | null;
  /** Who did it. Null when no account is involved (for example a failed login). */
  actorId?: string | null;
  approvedById?: string | null;
  action: AuditAction;
  resourceType: string;
  resourceId?: string | null;
  before?: unknown;
  after?: unknown;
  requestId?: string;
};

export type AuditRow = {
  organizationId: string;
  branchId: string | null;
  actorId: string | null;
  approvedById: string | null;
  action: AuditAction;
  resourceType: string;
  resourceId: string | null;
  before: AuditJsonValue | undefined;
  after: AuditJsonValue | undefined;
  requestId: string | null;
};

/** Append-only by design: there is no update or delete. The database also enforces it. */
export type AuditStore = {
  insert(row: AuditRow): Promise<void>;
};
