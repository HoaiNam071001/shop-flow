import { Prisma } from '@prisma/client';

export function soldAtBranchWhere(
  organizationId: string,
  branchId: string,
): Prisma.ProductWhereInput {
  const link = { organizationId, branchId };
  return {
    status: 'active',
    OR: [
      { scopeMode: 'all' },
      { scopeMode: 'only', branchScopes: { some: link } },
      { scopeMode: 'except', branchScopes: { none: link } },
    ],
  };
}

export function soldAtBranchSql(branchId: string | undefined): Prisma.Sql {
  if (branchId === undefined) {
    return Prisma.empty;
  }
  const matchingBranch = Prisma.sql`EXISTS (
    SELECT 1 FROM product_branch_scopes AS scope
    WHERE scope.product_id = products.id
      AND scope.organization_id = products.organization_id
      AND scope.branch_id = ${branchId}::uuid
  )`;
  return Prisma.sql`AND status = 'active' AND (
    scope_mode = 'all' OR
    (scope_mode = 'only' AND ${matchingBranch}) OR
    (scope_mode = 'except' AND NOT ${matchingBranch})
  )`;
}
