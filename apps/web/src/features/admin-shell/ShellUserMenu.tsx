import { Menu } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

export type ShellUser = { name: string; onSwitchWorkspace: () => void; onSignOut: () => void };

/** The signed-in user's name, opening a menu to change workspace or sign out. */
export function ShellUserMenu({ name, onSwitchWorkspace, onSignOut }: ShellUser): ReactNode {
  return (
    <Menu
      label={name}
      variant="ghost"
      size="sm"
      align="end"
      items={[
        { label: t('shell.switchWorkspace'), icon: 'store', onSelect: onSwitchWorkspace },
        { divider: true },
        { label: t('auth.logout'), icon: 'user', onSelect: onSignOut },
      ]}
    />
  );
}
