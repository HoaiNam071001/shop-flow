import { PERMISSIONS } from '@shopflow/contracts';
import { describe, expect, it } from 'vitest';

import { AppError } from '@/common/errors/app-error';

import {
  assertOrganizationWide,
  branchScopeFor,
  hasPermission,
  isBranchInScope,
} from './access-control';
import { type AuthContext, type Grant } from './auth.types';

const BRANCH_A = '0198a000-0000-7000-8000-00000000000a';
const BRANCH_B = '0198a000-0000-7000-8000-00000000000b';

function contextWith(...grants: Grant[]): AuthContext {
  return {
    userId: '0198a000-0000-7000-8000-000000000001',
    organizationId: '0198a000-0000-7000-8000-000000000002',
    email: 'staff@example.com',
    displayName: 'Staff',
    grants,
  };
}

function grant(branchId: string | null, ...permissions: Grant['permissions']): Grant {
  return { roleKey: 'role', branchId, permissions };
}

describe('hasPermission', () => {
  it('when the user has no grant with the permission then it is denied', () => {
    const auth = contextWith(grant(BRANCH_A, PERMISSIONS.ORDER_CREATE));
    expect(hasPermission(auth, PERMISSIONS.ORDER_VOID)).toBe(false);
  });

  it('when the grant is for one branch then only that branch is allowed', () => {
    const auth = contextWith(grant(BRANCH_A, PERMISSIONS.ORDER_VOID));
    expect(hasPermission(auth, PERMISSIONS.ORDER_VOID, BRANCH_A)).toBe(true);
    expect(hasPermission(auth, PERMISSIONS.ORDER_VOID, BRANCH_B)).toBe(false);
  });

  it('when the grant is organization-wide then every branch is allowed', () => {
    const auth = contextWith(grant(null, PERMISSIONS.ORDER_VOID));
    expect(hasPermission(auth, PERMISSIONS.ORDER_VOID, BRANCH_B)).toBe(true);
  });

  it('when no branch is given then any grant with the permission is enough', () => {
    const auth = contextWith(grant(BRANCH_A, PERMISSIONS.ORDER_VOID));
    expect(hasPermission(auth, PERMISSIONS.ORDER_VOID)).toBe(true);
  });
});

describe('branchScopeFor', () => {
  it('when one grant is organization-wide then the scope is all branches', () => {
    const auth = contextWith(
      grant(BRANCH_A, PERMISSIONS.REPORT_BRANCH_VIEW),
      grant(null, PERMISSIONS.REPORT_BRANCH_VIEW),
    );
    expect(branchScopeFor(auth, PERMISSIONS.REPORT_BRANCH_VIEW)).toEqual({ kind: 'all' });
  });

  it('when grants are per branch then the scope lists each branch once', () => {
    const auth = contextWith(
      grant(BRANCH_A, PERMISSIONS.REPORT_BRANCH_VIEW),
      grant(BRANCH_A, PERMISSIONS.REPORT_BRANCH_VIEW),
      grant(BRANCH_B, PERMISSIONS.REPORT_BRANCH_VIEW),
    );
    expect(branchScopeFor(auth, PERMISSIONS.REPORT_BRANCH_VIEW)).toEqual({
      kind: 'branches',
      branchIds: [BRANCH_A, BRANCH_B],
    });
  });

  it('when no grant has the permission then the scope is empty', () => {
    const auth = contextWith(grant(BRANCH_A, PERMISSIONS.ORDER_CREATE));
    expect(branchScopeFor(auth, PERMISSIONS.ORDER_VOID)).toEqual({
      kind: 'branches',
      branchIds: [],
    });
  });
});

describe('isBranchInScope', () => {
  it('when the scope lists branches then only those are inside', () => {
    const scope = { kind: 'branches', branchIds: [BRANCH_A] } as const;
    expect(isBranchInScope(scope, BRANCH_A)).toBe(true);
    expect(isBranchInScope(scope, BRANCH_B)).toBe(false);
  });

  it('when the scope is all then any branch is inside', () => {
    expect(isBranchInScope({ kind: 'all' }, BRANCH_B)).toBe(true);
  });
});

describe('assertOrganizationWide', () => {
  it('when the grant covers the whole organization then it passes', () => {
    const auth = contextWith(grant(null, PERMISSIONS.USER_MANAGE));
    expect(() => {
      assertOrganizationWide(auth, PERMISSIONS.USER_MANAGE);
    }).not.toThrow();
  });

  it('when the grant covers one branch or another permission then it is forbidden', () => {
    const auth = contextWith(
      grant(BRANCH_A, PERMISSIONS.USER_MANAGE),
      grant(null, PERMISSIONS.REPORT_BRANCH_VIEW),
    );
    expect(() => {
      assertOrganizationWide(auth, PERMISSIONS.USER_MANAGE);
    }).toThrow(AppError);
  });
});
