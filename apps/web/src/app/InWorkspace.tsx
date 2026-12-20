import type { Branch } from '@shopflow/contracts';
import { type ReactNode } from 'react';

import type { Session } from '@/features/auth';

import { AdminFrame } from './AdminFrame';
import { Forbidden } from './Forbidden';
import { NotFound } from './NotFound';
import { PosFrame } from './PosFrame';
import { findAdminScreen, isPosRoute, posPermission } from './screens';

type InWorkspaceProps = {
  route: string;
  session: Session;
  branches: readonly Branch[];
  branchId: string;
  permissions: ReadonlySet<string>;
  onBranchChange: (branchId: string) => void;
  onSignOut: () => void;
};

/** A screen of the chosen workspace, or the C05 page that explains why it cannot open. */
export function InWorkspace(props: InWorkspaceProps): ReactNode {
  const { route, session, branchId, permissions, onSignOut } = props;
  const pos = isPosRoute(route);
  const found = pos ? undefined : findAdminScreen(route);
  if (!pos && !found) {
    return <NotFound />;
  }
  const permission = found
    ? (found.screen.readPermission ?? found.screen.permission)
    : posPermission();
  if (!permissions.has(permission)) {
    return <Forbidden permission={permission} route={route} onSwitchAccount={onSignOut} />;
  }
  const { user, accessToken: token } = session;
  if (!found) {
    return <PosFrame route={route} token={token} userId={user.id} branchId={branchId} />;
  }
  return (
    <AdminFrame
      route={route}
      user={user}
      token={token}
      branches={props.branches}
      branchId={branchId}
      permissions={permissions}
      found={found}
      onBranchChange={props.onBranchChange}
      onSignOut={onSignOut}
    />
  );
}
