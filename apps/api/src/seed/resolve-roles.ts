import { type PermissionKey } from '@shopflow/contracts';

import { type RoleDefinition } from './role-definitions';

/**
 * Expands inheritance into a flat permission list per role key.
 * Throws on an unknown parent or a cycle, because both are mistakes in the data.
 */
export function resolveRolePermissions(
  definitions: readonly RoleDefinition[],
): Map<string, PermissionKey[]> {
  const byKey = new Map(definitions.map((definition) => [definition.key, definition]));
  const resolved = new Map<string, PermissionKey[]>();

  function resolve(key: string, path: readonly string[]): PermissionKey[] {
    const cached = resolved.get(key);
    if (cached) {
      return cached;
    }
    const definition = byKey.get(key);
    if (!definition) {
      throw new Error(`Role "${path.at(-1) ?? key}" inherits unknown role "${key}"`);
    }
    if (path.includes(key)) {
      throw new Error(`Role inheritance cycle: ${[...path, key].join(' -> ')}`);
    }
    const inherited = definition.inherits.flatMap((parent) => resolve(parent, [...path, key]));
    const permissions = [...new Set([...inherited, ...definition.permissions])];
    resolved.set(key, permissions);
    return permissions;
  }

  for (const definition of definitions) {
    resolve(definition.key, []);
  }
  return resolved;
}
