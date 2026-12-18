import { type ReactNode } from 'react';

import { useAuth, type Session } from '@/features/auth';
import { UiGallery } from '@/features/ui-gallery';
import { useWorkspace, type Workspace, type WorkspaceChoice } from '@/features/workspace';
import { permissionsIn } from '@/lib/access';

import { AdminFrame } from './AdminFrame';
import { PosFrame } from './PosFrame';
import { WorkspaceScreen } from './WorkspaceScreen';
import { Forbidden, NotFound, Redirect } from './access-pages';
import { ROUTES, useRoute } from './routes';
import { findAdminScreen, isPosRoute, posPermission, spacesFor } from './screens';

/** Renders behind AuthGate: only a signed-in user gets here. */
export function App(): ReactNode {
  const { state } = useAuth();
  if (state.status !== 'authenticated') {
    return null;
  }
  return <SignedIn key={state.session.user.id} session={state.session} />;
}

function SignedIn({ session }: { session: Session }): ReactNode {
  const route = useRoute();
  const { signOut } = useAuth();
  const workspace = useWorkspace(session.user.id);
  const signOutNow = (): void => {
    void signOut();
  };
  if (import.meta.env.DEV && route === ROUTES.ui) {
    return <UiGallery />;
  }
  const { choice } = workspace;
  const permissions = choice ? permissionsIn(session.user, choice.branchId) : new Set<string>();
  const space = spacesFor(permissions).find((item) => item.id === choice?.space);
  if (!choice || !space || route === ROUTES.workspace) {
    const { user, accessToken } = session;
    return (
      <WorkspaceScreen
        user={user}
        token={accessToken}
        workspace={workspace}
        onSignOut={signOutNow}
      />
    );
  }
  if (route === ROUTES.home) {
    return <Redirect to={space.href} />;
  }
  const context = { route, session, choice, permissions, workspace, signOut: signOutNow };
  return <InWorkspace {...context} />;
}

type InWorkspaceProps = {
  route: string;
  session: Session;
  choice: WorkspaceChoice;
  permissions: ReadonlySet<string>;
  workspace: Workspace;
  signOut: () => void;
};

/** A screen of the chosen workspace, or the C05 page that explains why it cannot open. */
function InWorkspace(props: InWorkspaceProps): ReactNode {
  const { route, session, choice, permissions, workspace, signOut } = props;
  const found = isPosRoute(route) ? undefined : findAdminScreen(route);
  const permission = found ? found.screen.permission : posPermission();
  if (!isPosRoute(route) && !found) {
    return <NotFound />;
  }
  if (!permissions.has(permission)) {
    return <Forbidden permission={permission} route={route} onSwitchAccount={signOut} />;
  }
  const { user, accessToken: token } = session;
  return found ? (
    <AdminFrame
      route={route}
      user={user}
      token={token}
      branchId={choice.branchId}
      permissions={permissions}
      found={found}
      onBranchChange={workspace.switchBranch}
      onSignOut={signOut}
    />
  ) : (
    <PosFrame route={route} token={token} userId={user.id} branchId={choice.branchId} />
  );
}
