import { Prisma } from '@prisma/client';
import { type ProductScope } from '@shopflow/contracts';

import { assertScopeUnchanged, invalidScopeBranch } from './product-scope.rules';

type ProductKey = { organizationId: string; id: string };

export async function checkScopeBranches(
  tx: Prisma.TransactionClient,
  organizationId: string,
  scope: ProductScope,
  retained: readonly string[] = [],
): Promise<void> {
  if (scope.branchIds.length === 0) {
    return;
  }
  const allowed = retained.length
    ? Prisma.sql`OR id IN (${Prisma.join(retained.map((id) => Prisma.sql`${id}::uuid`))})`
    : Prisma.empty;
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM branches
    WHERE organization_id = ${organizationId}::uuid
      AND id IN (${Prisma.join(scope.branchIds.map((id) => Prisma.sql`${id}::uuid`))})
      AND (is_active ${allowed})
    ORDER BY id
    FOR SHARE`;
  if (rows.length !== scope.branchIds.length) {
    throw invalidScopeBranch();
  }
}

/** Serializes scope changes and checks that the service authorized the scope still stored. */
export async function replaceScopeLinks(
  tx: Prisma.TransactionClient,
  { organizationId, id }: ProductKey,
  before: ProductScope,
  scope: ProductScope,
): Promise<boolean> {
  const [locked] = await tx.$queryRaw<{ scopeMode: ProductScope['mode'] }[]>`
    SELECT scope_mode::text AS "scopeMode" FROM products
    WHERE id = ${id}::uuid AND organization_id = ${organizationId}::uuid
    FOR UPDATE`;
  if (!locked) {
    return false;
  }
  const where = { organizationId, productId: id };
  const links = await tx.productBranchScope.findMany({ where, select: { branchId: true } });
  const branchIds = links.map((link) => link.branchId);
  assertScopeUnchanged(before, { mode: locked.scopeMode, branchIds });
  await checkScopeBranches(tx, organizationId, scope, branchIds);
  await tx.productBranchScope.deleteMany({ where });
  if (scope.branchIds.length) {
    await tx.productBranchScope.createMany({
      data: scope.branchIds.map((branchId) => ({ ...where, branchId })),
    });
  }
  return true;
}
