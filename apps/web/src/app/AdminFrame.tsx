import { PERMISSIONS, type AuthUser } from '@shopflow/contracts';
import { type ReactNode } from 'react';

import { AdminShell } from '@/features/admin-shell';
import { Catalog } from '@/features/catalog';
import { HealthBadge } from '@/features/health';
import { ThemeToggle } from '@/features/theme';
import { t } from '@/i18n';
import { grantedBranchIds } from '@/lib/access';
import { useBranches } from '@/lib/branches';

import { ROUTES } from './routes';
import { adminGroupsFor, type AdminGroup, type AdminScreen, spacesFor } from './screens';

type AdminFrameProps = {
  route: string;
  user: AuthUser;
  token: string;
  branchId: string;
  permissions: ReadonlySet<string>;
  found: { group: AdminGroup; screen: AdminScreen };
  onBranchChange: (branchId: string) => void;
  onSignOut: () => void;
};

/** An admin screen inside the a00 shell, with the navigation this user may see. */
export function AdminFrame(props: AdminFrameProps): ReactNode {
  const { route, user, token, branchId, permissions, found } = props;
  const branches = useBranches({ token, userId: user.id });
  const sections = adminGroupsFor(permissions).map((group) => ({
    title: t(group.title),
    items: group.screens.map((screen) => ({
      id: screen.id,
      label: t(screen.label),
      icon: screen.icon,
      href: screen.href,
    })),
  }));
  const canSell = spacesFor(permissions).some((space) => space.id === 'pos');
  return (
    <AdminShell
      nav={{ sections, current: found.screen.id, posHref: canSell ? ROUTES.pos : undefined }}
      page={{
        title: t(found.screen.label),
        crumb: `${t(found.group.title)} / ${t(found.screen.label)}`,
      }}
      branch={{ list: branches.data ?? [], current: branchId, onChange: props.onBranchChange }}
      user={{
        name: user.displayName,
        onSignOut: props.onSignOut,
        onSwitchWorkspace: () => {
          window.location.assign(ROUTES.workspace);
        },
      }}
      tools={<ThemeToggle />}
      connection={<HealthBadge />}
    >
      <Catalog
        key={route}
        route={route}
        token={token}
        userId={user.id}
        branchIds={grantedBranchIds(user)}
        manage={permissions.has(PERMISSIONS.CATALOG_MANAGE)}
      />
    </AdminShell>
  );
}
