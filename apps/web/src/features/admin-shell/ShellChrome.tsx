import { IconButton } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { BrandMark } from '@/components/BrandMark';
import { t } from '@/i18n';

import { BranchSwitcher, type ShellBranch } from './BranchSwitcher';
import { ShellUserMenu, type ShellUser } from './ShellUserMenu';
import styles from './admin-shell.module.css';

type ShellChromeProps = {
  rail: boolean;
  onToggleRail: () => void;
  branch: {
    list: readonly ShellBranch[];
    current: ShellBranch | undefined;
    onChange: (id: string) => void;
  };
  user: ShellUser;
  tools?: ReactNode;
};

/** Top bar of the admin shell: sidebar toggle, brand, branch switcher, tools and user menu. */
export function ShellChrome({
  rail,
  onToggleRail,
  branch,
  user,
  tools,
}: ShellChromeProps): ReactNode {
  return (
    <header className={styles.chrome}>
      <IconButton
        icon="menu"
        variant="ghost"
        label={t(rail ? 'shell.expand' : 'shell.collapse')}
        aria-expanded={!rail}
        onClick={onToggleRail}
      />
      <BrandMark />
      <span className={styles.name}>{t('app.name')}</span>
      <BranchSwitcher branches={branch.list} current={branch.current} onChange={branch.onChange} />
      <span className={styles.spacer} />
      {tools}
      <ShellUserMenu {...user} />
    </header>
  );
}
