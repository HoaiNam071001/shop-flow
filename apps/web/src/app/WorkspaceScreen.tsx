import type { AuthUser } from '@shopflow/contracts';
import { type ReactNode, useCallback } from 'react';

import { ThemeToggle } from '@/features/theme';
import {
  WorkspacePage,
  type Choice,
  type Workspace,
  type WorkspaceEntry,
} from '@/features/workspace';
import { t } from '@/i18n';
import { permissionsIn } from '@/lib/access';

import { spacesFor } from './screens';

type WorkspaceScreenProps = {
  user: AuthUser;
  token: string;
  workspace: Workspace;
  onSignOut: () => void;
};

/** C02 wired to the screen table: which workspaces each branch opens, and where each starts. */
export function WorkspaceScreen({
  user,
  token,
  workspace,
  onSignOut,
}: WorkspaceScreenProps): ReactNode {
  const { choose } = workspace;
  const spacesIn = useCallback(
    (branchId: string): Choice[] =>
      spacesFor(permissionsIn(user, branchId)).map((space) => ({
        value: space.id,
        label: t(space.label),
        icon: space.icon,
      })),
    [user],
  );
  const enter = useCallback(
    ({ branchId, space, remember }: WorkspaceEntry) => {
      const chosen = spacesFor(permissionsIn(user, branchId)).find((item) => item.id === space);
      if (chosen) {
        choose({ branchId, space: chosen.id }, remember);
        window.location.assign(chosen.href);
      }
    },
    [user, choose],
  );
  return (
    <WorkspacePage
      user={user}
      token={token}
      spacesIn={spacesIn}
      current={workspace.choice ?? undefined}
      onEnter={enter}
      onSignOut={onSignOut}
      corner={<ThemeToggle />}
    />
  );
}
