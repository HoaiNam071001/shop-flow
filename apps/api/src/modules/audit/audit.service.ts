import { Inject, Injectable } from '@nestjs/common';

import { toAuditJson } from './audit-json';
import { AuditRepository } from './audit.repository';
import { type AuditEntry, type AuditStore } from './audit.types';

@Injectable()
export class AuditService {
  constructor(@Inject(AuditRepository) private readonly store: AuditStore) {}

  /** Appends one row. Secrets in `before` / `after` are removed before anything is stored. */
  record(entry: AuditEntry, store: AuditStore = this.store): Promise<void> {
    return store.insert({
      organizationId: entry.organizationId,
      branchId: entry.branchId ?? null,
      actorId: entry.actorId ?? null,
      approvedById: entry.approvedById ?? null,
      action: entry.action,
      resourceType: entry.resourceType,
      resourceId: entry.resourceId ?? null,
      before: toAuditJson(entry.before),
      after: toAuditJson(entry.after),
      requestId: entry.requestId ?? null,
    });
  }
}
