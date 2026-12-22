import type { Prisma } from '@prisma/client';

import { type AuditEntry, type AuditService } from '@/modules/audit';

/** One payment setup write: inside the organization-locked transaction, on behalf of one user. */
export type PaymentWrite = {
  tx: Prisma.TransactionClient;
  organizationId: string;
  actorId: string;
  audit: AuditService;
};

type Change = Pick<
  AuditEntry,
  'branchId' | 'action' | 'resourceType' | 'resourceId' | 'before' | 'after'
>;

/** Appends the audit row in the same transaction, so a rolled back write leaves no trace. */
export function recordChange(
  { tx, organizationId, actorId, audit }: PaymentWrite,
  change: Change,
): Promise<void> {
  return audit.record(
    { organizationId, actorId, ...change },
    {
      insert: async (row) => {
        await tx.auditLog.create({ data: row });
      },
    },
  );
}
