import type { PermissionKey } from '@shopflow/contracts';
import { type ReactNode, useEffect } from 'react';

import { ErrorPage } from '@/components/ErrorPage';
import { ThemeToggle } from '@/features/theme';
import { t, type MessageKey } from '@/i18n';

import { ROUTES, replaceRoute } from './routes';

/** Names of the permissions a screen in app/screens.ts can require. */
const PERMISSION_LABELS: Partial<Record<PermissionKey, MessageKey>> = {
  'catalog.manage': 'permission.catalog.manage',
  'table.view': 'permission.table.view',
};

type ForbiddenProps = { permission: PermissionKey; route: string; onSwitchAccount: () => void };

/** C05 403: the screen exists but the user lacks its permission in the chosen branch. */
export function Forbidden({ permission, route, onSwitchAccount }: ForbiddenProps): ReactNode {
  const label = PERMISSION_LABELS[permission];
  return (
    <ErrorPage
      kind="forbidden"
      missing={label ? t(label) : permission}
      details={[
        { label: t('error.code'), value: 'FORBIDDEN' },
        { label: t('error.page'), value: route },
      ]}
      homeHref={ROUTES.home}
      onSwitchAccount={onSwitchAccount}
      corner={<ThemeToggle />}
    />
  );
}

/** C05 404: no screen at this address. */
export function NotFound(): ReactNode {
  return <ErrorPage kind="notFound" homeHref={ROUTES.home} corner={<ThemeToggle />} />;
}

/** Replaces the current address. Navigation is the external system this effect syncs with. */
export function Redirect({ to }: { to: string }): ReactNode {
  useEffect(() => {
    replaceRoute(to);
  }, [to]);
  return null;
}
