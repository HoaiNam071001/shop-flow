import { type ReactNode } from 'react';

import { useSignOutAction, type Session } from '@/features/auth';
import { UiGallery } from '@/features/ui-gallery';
import { useWorkspace } from '@/features/workspace';
import { t } from '@/i18n';
import { useBranches } from '@/lib/branches';

import { InWorkspace } from './InWorkspace';
import { Redirect } from './Redirect';
import { WorkspaceScreen } from './WorkspaceScreen';
import { resolveWorkspace } from './resolve-workspace';
import { ROUTES, useRoute } from './routes';

/** Picks the workspace (C02) until there is a valid one, then opens the routed screen in it. */
export function SignedIn({ session }: { session: Session }): ReactNode {
  const route = useRoute();
  const signOutNow = useSignOutAction();
  const { user, accessToken: token } = session;
  const workspace = useWorkspace(user.id);
  const branches = useBranches({ token, userId: user.id });
  if (import.meta.env.DEV && route === ROUTES.ui) {
    return <UiGallery />;
  }
  const { choice } = workspace;
  if (choice && branches.isPending) {
    return <p role="status">{t('loading')}</p>;
  }
  const resolved = resolveWorkspace(user, choice, branches.data);
  if (!resolved || route === ROUTES.workspace) {
    return (
      <WorkspaceScreen
        user={user}
        token={token}
        workspace={workspace}
        autoEnter={route !== ROUTES.workspace}
        onSignOut={signOutNow}
      />
    );
  }
  if (route === ROUTES.home) {
    return <Redirect to={resolved.space.href} />;
  }
  return (
    <InWorkspace
      route={route}
      session={session}
      branches={branches.data ?? []}
      branchId={resolved.branch.id}
      permissions={resolved.permissions}
      onBranchChange={workspace.switchBranch}
      onSignOut={signOutNow}
    />
  );
}
