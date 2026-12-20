import { describe, expect, it } from 'vitest';

import {
  BRANCHES_PER_SCOPE_MAX,
  isSoldAtBranch,
  productScopeSchema,
  soldBranchIds,
} from './catalog-product-scope';

const A = '0198a000-0000-7000-8000-0000000000aa';
const B = '0198a000-0000-7000-8000-0000000000bb';
const NEW_BRANCH = '0198a000-0000-7000-8000-0000000000cc';

describe('productScopeSchema', () => {
  it.each([
    { mode: 'all', branchIds: [A] },
    { mode: 'only', branchIds: [] },
    { mode: 'except', branchIds: [] },
    { mode: 'only', branchIds: [A, A] },
    { mode: 'except', branchIds: [A, A.toUpperCase()] },
    { mode: 'only', branchIds: ['bad-id'] },
    { mode: 'unknown', branchIds: [] },
  ])('rejects %j', (scope) => {
    expect(productScopeSchema.safeParse(scope).success).toBe(false);
  });

  it('normalizes UUIDs', () => {
    expect(productScopeSchema.parse({ mode: 'only', branchIds: [A.toUpperCase()] })).toEqual({
      mode: 'only',
      branchIds: [A],
    });
  });

  it('caps the number of branches', () => {
    const branchIds = Array.from(
      { length: BRANCHES_PER_SCOPE_MAX + 1 },
      (_, index) => `0198a000-0000-7000-8000-${index.toString(16).padStart(12, '0')}`,
    );
    expect(productScopeSchema.safeParse({ mode: 'only', branchIds }).success).toBe(false);
    expect(
      productScopeSchema.safeParse({ mode: 'only', branchIds: branchIds.slice(1) }).success,
    ).toBe(true);
  });
});

describe('branch sale rules', () => {
  it.each([
    { mode: 'all', branchIds: [], expected: [A, B, NEW_BRANCH] },
    { mode: 'only', branchIds: [A], expected: [A] },
    { mode: 'except', branchIds: [A], expected: [B, NEW_BRANCH] },
  ])(
    'resolves $mode for the original branches and a newly opened one',
    ({ expected, ...input }) => {
      const scope = productScopeSchema.parse(input);
      for (const id of [A, B, NEW_BRANCH]) {
        expect(isSoldAtBranch(scope, id)).toBe(expected.includes(id));
      }
      expect(soldBranchIds(scope, [A, A, B, NEW_BRANCH, B])).toEqual(expected);
      expect(soldBranchIds(scope, [])).toEqual([]);
    },
  );
});
