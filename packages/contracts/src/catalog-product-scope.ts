import { z } from 'zod';

export const PRODUCT_SCOPE_MODES = ['all', 'only', 'except'] as const;
export const BRANCHES_PER_SCOPE_MAX = 200;

export const productScopeBranchIdSchema = z.string().uuid().toLowerCase();

export const productScopeSchema = z
  .object({
    mode: z.enum(PRODUCT_SCOPE_MODES),
    branchIds: z.array(productScopeBranchIdSchema).max(BRANCHES_PER_SCOPE_MAX),
  })
  .strict()
  .refine(({ mode, branchIds }) => (mode === 'all') === (branchIds.length === 0), {
    path: ['branchIds'],
    message: 'All requires an empty branch list; only and except require at least one branch',
  })
  .refine(({ branchIds }) => new Set(branchIds).size === branchIds.length, {
    path: ['branchIds'],
    message: 'Branch IDs must be unique',
  });

export type ProductScope = z.infer<typeof productScopeSchema>;

export function isSoldAtBranch(scope: ProductScope, branchId: string): boolean {
  switch (scope.mode) {
    case 'all':
      return true;
    case 'only':
      return scope.branchIds.includes(branchId);
    case 'except':
      return !scope.branchIds.includes(branchId);
  }
}

export function soldBranchIds(scope: ProductScope, allBranchIds: readonly string[]): string[] {
  return [...new Set(allBranchIds)].filter((id) => isSoldAtBranch(scope, id));
}
