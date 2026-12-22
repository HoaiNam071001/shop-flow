import type { Prisma } from '@prisma/client';

import { type AuditEntry, type AuditService } from '@/modules/audit';

import { type KitchenBranch } from './kitchen-rows';

/** One kitchen setup write: inside the branch-locked transaction, on behalf of one user. */
export type KitchenWrite = {
  tx: Prisma.TransactionClient;
  scope: KitchenBranch;
  actorId: string;
  audit: AuditService;
};

type Change = Pick<AuditEntry, 'action' | 'resourceType' | 'resourceId' | 'before' | 'after'>;

/** Appends the audit row in the same transaction, so a rolled back write leaves no trace. */
export function recordChange(
  { tx, scope, actorId, audit }: KitchenWrite,
  change: Change,
): Promise<void> {
  return audit.record(
    { ...scope, actorId, ...change },
    {
      insert: async (row) => {
        await tx.auditLog.create({ data: row });
      },
    },
  );
}
