import { PERMISSIONS, productScopeSchema } from '@shopflow/contracts';
import { describe, expect, it } from 'vitest';

import { AppError } from '@/common/errors/app-error';
import { type AuthContext } from '@/modules/auth';

import { assertScopeUnchanged, checkScopeWrite } from './product-scope.rules';
import { nextTestId } from './testing/test-ids';

const LOCAL = nextTestId();
const OTHER = nextTestId();
const auth: AuthContext = {
  userId: nextTestId(),
  organizationId: nextTestId(),
  email: 'manager@example.com',
  displayName: 'Manager',
  grants: [
    { roleKey: 'manager', branchId: LOCAL, permissions: [PERMISSIONS.CATALOG_MANAGE] },
    { roleKey: 'reader', branchId: null, permissions: [PERMISSIONS.MENU_VIEW] },
  ],
};

describe('authorization for changing a product scope', () => {
  it('allows a manager to set only their granted branch', () => {
    expect(() => {
      checkScopeWrite(auth, { mode: 'only', branchIds: [LOCAL] });
    }).not.toThrow();
  });

  it.each([
    { mode: 'all', branchIds: [] },
    { mode: 'except', branchIds: [LOCAL] },
    { mode: 'only', branchIds: [LOCAL, OTHER] },
  ])('rejects %j when the organization-wide permission is read-only', (input) => {
    const scope = productScopeSchema.parse(input);
    expect(() => {
      checkScopeWrite(auth, scope);
    }).toThrow(AppError);
  });

  it('accepts reordered links but detects changes after authorization', () => {
    const before = { mode: 'only', branchIds: [LOCAL, OTHER] } as const;
    const scope = productScopeSchema.parse(before);
    expect(() => {
      assertScopeUnchanged(scope, { mode: 'only', branchIds: [OTHER, LOCAL] });
    }).not.toThrow();
    expect(() => {
      assertScopeUnchanged(scope, { mode: 'only', branchIds: [OTHER] });
    }).toThrow(AppError);
  });
});
