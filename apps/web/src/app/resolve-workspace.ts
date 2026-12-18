import type { AuthUser, Branch } from '@shopflow/contracts';

import type { WorkspaceChoice } from '@/features/workspace';
import { permissionsIn } from '@/lib/access';

import { spacesFor, type Space } from './screens';

export type ResolvedWorkspace = { branch: Branch; permissions: ReadonlySet<string>; space: Space };

/**
 * The saved choice, if it still holds: the branch is one the user can reach today and the
 * workspace is still open to them there. Otherwise undefined, and C02 asks again.
 */
export function resolveWorkspace(
  user: AuthUser,
  choice: WorkspaceChoice | null,
  branches: readonly Branch[] | undefined,
): ResolvedWorkspace | undefined {
  const branch = branches?.find((item) => item.id === choice?.branchId);
  if (!choice || !branch) {
    return undefined;
  }
  const permissions = permissionsIn(user, branch.id);
  const space = spacesFor(permissions).find((item) => item.id === choice.space);
  return space ? { branch, permissions, space } : undefined;
}
