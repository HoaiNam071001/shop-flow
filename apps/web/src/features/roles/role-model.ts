import { type PermissionKey, type Role } from '@shopflow/contracts';

/** Edits not saved yet: the permission set each role is being given. */
export type Draft = ReadonlyMap<string, readonly PermissionKey[]>;

/** The permissions a role has now, with unsaved edits applied. */
export function currentPermissions(role: Role, draft: Draft): readonly PermissionKey[] {
  return draft.get(role.id) ?? role.permissions;
}

/** Ticks or unticks one permission of a role. Back to the saved set drops the draft. */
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
