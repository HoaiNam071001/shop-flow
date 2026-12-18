import { ERROR_CODES, type PermissionKey } from '@shopflow/contracts';
import { type ReactNode } from 'react';

import { ErrorPage } from '@/components/ErrorPage';
import { ThemeToggle } from '@/features/theme';
import { t } from '@/i18n';

import { ROUTES } from './routes';
import { PERMISSION_LABELS } from './screens';

type ForbiddenProps = { permission: PermissionKey; route: string; onSwitchAccount: () => void };

/** C05 403: the screen exists but the user lacks its permission in the chosen branch. */
export function Forbidden({ permission, route, onSwitchAccount }: ForbiddenProps): ReactNode {
  const label = PERMISSION_LABELS[permission];
  return (
    <ErrorPage
      kind="forbidden"
      missing={label ? t(label) : permission}
      details={[
        { label: t('error.code'), value: ERROR_CODES.FORBIDDEN },
        { label: t('error.page'), value: route },
      ]}
      homeHref={ROUTES.home}
      onSwitchAccount={onSwitchAccount}
      corner={<ThemeToggle />}
    />
  );
}
