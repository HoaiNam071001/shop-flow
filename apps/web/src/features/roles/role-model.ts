import { type PermissionKey, type Role } from '@shopflow/contracts';

/** Edits not saved yet: the permission set each custom role is being given. */
export type Draft = ReadonlyMap<string, readonly PermissionKey[]>;

export type Source = { kind: 'none' } | { kind: 'own' } | { kind: 'inherited'; from: string };

/**
 * Where a default role gets a permission from. `role.permissions` already holds the inherited
 * ones, so a permission is "inherited" when a role it inherits from has it too.
 */
export function sourceOf(role: Role, permission: PermissionKey, roles: readonly Role[]): Source {
  if (!role.permissions.includes(permission)) {
    return { kind: 'none' };
  }
  const parent = role.inherits
    .map((key) => roles.find((candidate) => candidate.key === key))
    .find((candidate) => candidate?.permissions.includes(permission));
  return parent ? { kind: 'inherited', from: parent.name } : { kind: 'own' };
}

/** The permissions a custom role has now, with unsaved edits applied. */
export function currentPermissions(role: Role, draft: Draft): readonly PermissionKey[] {
  return draft.get(role.id) ?? role.permissions;
}

/** Ticks or unticks one permission of a custom role. Back to the saved set drops the draft. */
export function toggled(
  draft: Draft,
  role: Role,
  permission: PermissionKey,
  checked: boolean,
): Draft {
  const now = currentPermissions(role, draft);
  const next = checked
    ? [...now.filter((key) => key !== permission), permission]
    : now.filter((key) => key !== permission);
  const result = new Map(draft);
  const same =
    next.length === role.permissions.length && next.every((key) => role.permissions.includes(key));
  if (same) {
    result.delete(role.id);
  } else {
    result.set(role.id, next);
  }
  return result;
}
