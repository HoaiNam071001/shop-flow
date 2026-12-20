import type { Prisma } from '@prisma/client';
import { FLOOR_PLAN_CONFLICTS } from '@shopflow/contracts';

import { conflict, notFound } from './order-errors';

export type FloorBranch = { organizationId: string; branchId: string };

export function branchWhere(scope: FloorBranch): { id: string; organizationId: string } {
  return { id: scope.branchId, organizationId: scope.organizationId };
}

/** Every writer, including legacy table endpoints, takes the same branch row lock. */
export async function advanceFloorVersion(
  tx: Prisma.TransactionClient,
  scope: FloorBranch,
  version?: number,
): Promise<void> {
  const result = await tx.branch.updateMany({
    where: { ...branchWhere(scope), floorPlanVersion: version },
    data: { floorPlanVersion: { increment: 1 } },
  });
  if (result.count === 0) {
    if (version === undefined || !(await tx.branch.count({ where: branchWhere(scope) }))) {
      throw notFound('Branch');
    }
    throw conflict('The floor plan changed. Reload it before saving.', {
      reason: FLOOR_PLAN_CONFLICTS.stale,
    });
  }
}
