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

import { replaceRoute } from './routes';
import { spacesFor } from './screens';

type WorkspaceScreenProps = {
  user: AuthUser;
  token: string;
  workspace: Workspace;
  /** False when the user opened the picker on purpose. */
  autoEnter: boolean;
  onSignOut: () => void;
};

/** C02 wired to the screen table: which workspaces each branch opens, and where each starts. */
export function WorkspaceScreen(props: WorkspaceScreenProps): ReactNode {
  const { user, token, workspace, autoEnter, onSignOut } = props;
  const { choose, choice, remembered } = workspace;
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
        // Replace, not push: Back must not return to the picker and bounce forward again.
        replaceRoute(chosen.href);
      }
    },
    [user, choose],
  );
  return (
    <WorkspacePage
      user={user}
      token={token}
      spacesIn={spacesIn}
      current={choice ? { ...choice, remembered } : undefined}
      autoEnter={autoEnter}
      onEnter={enter}
      onSignOut={onSignOut}
      corner={<ThemeToggle />}
    />
  );
}
