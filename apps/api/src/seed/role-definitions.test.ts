import { PERMISSIONS, type PermissionKey } from '@shopflow/contracts';
import { describe, expect, it } from 'vitest';

import { resolveRolePermissions } from './resolve-roles';
import { OWNER_ROLE_KEY, ROLE_DEFINITIONS, type RoleDefinition } from './role-definitions';

function permissionsOf(key: string): PermissionKey[] {
  return resolveRolePermissions(ROLE_DEFINITIONS).get(key) ?? [];
}

describe('default roles', () => {
  it('when roles are resolved then the owner holds every permission that exists', () => {
    expect(new Set(permissionsOf(OWNER_ROLE_KEY))).toEqual(new Set(Object.values(PERMISSIONS)));
  });

  it('when a cashier is resolved then it inherits what a waiter can do', () => {
    expect(permissionsOf('cashier')).toEqual(
      expect.arrayContaining([PERMISSIONS.ORDER_CREATE, PERMISSIONS.PAYMENT_TAKE]),
    );
  });

  it.each([
    ['waiter', PERMISSIONS.PAYMENT_TAKE],
    ['cashier', PERMISSIONS.ORDER_VOID],
    ['cashier', PERMISSIONS.PAYMENT_REFUND],
    ['kitchen', PERMISSIONS.REPORT_BRANCH_VIEW],
    ['stock_keeper', PERMISSIONS.ORDER_CREATE],
    ['branch_manager', PERMISSIONS.USER_MANAGE],
    ['branch_manager', PERMISSIONS.ROLE_MANAGE],
    ['branch_manager', PERMISSIONS.REPORT_ORG_VIEW],
  ])('when role %s is resolved then it lacks %s', (role, permission) => {
    expect(permissionsOf(role)).not.toContain(permission);
  });

  it('when a manager is resolved then it can void, refund and use the stock tools', () => {
    expect(permissionsOf('branch_manager')).toEqual(
      expect.arrayContaining([
        PERMISSIONS.ORDER_VOID,
        PERMISSIONS.PAYMENT_REFUND,
        PERMISSIONS.INVENTORY_ADJUST,
        PERMISSIONS.PAYMENT_TAKE,
      ]),
    );
  });

  it('when a role is resolved then no permission is listed twice', () => {
    for (const permissions of resolveRolePermissions(ROLE_DEFINITIONS).values()) {
      expect(new Set(permissions).size).toBe(permissions.length);
    }
  });

  it('when role keys are listed then each is unique', () => {
    const keys = ROLE_DEFINITIONS.map((definition) => definition.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('resolveRolePermissions', () => {
  const base: RoleDefinition = { key: 'a', name: 'A', inherits: [], permissions: [] };

  it('when a role inherits an unknown role then it throws', () => {
    expect(() => resolveRolePermissions([{ ...base, inherits: ['missing'] }])).toThrow(/unknown/);
  });

  it('when roles inherit each other in a loop then it throws', () => {
    expect(() =>
      resolveRolePermissions([
        { ...base, key: 'a', inherits: ['b'] },
        { ...base, key: 'b', inherits: ['a'] },
      ]),
    ).toThrow(/cycle/);
  });
});
