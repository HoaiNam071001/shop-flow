import { Sidebar, SidebarLink, Toolbar, type SidebarProps } from '@shopflow/ui';
import { type ReactNode, useState } from 'react';

import { t } from '@/i18n';
import { cx } from '@/lib/cx';

import { type ShellBranch } from './BranchSwitcher';
import { PageTitle, type PageTitleProps } from './PageTitle';
import { ShellChrome } from './ShellChrome';
import { type ShellUser } from './ShellUserMenu';
import styles from './admin-shell.module.css';

export type AdminShellProps = {
  nav: { sections: SidebarProps['sections']; current: string; posHref?: string };
  page: PageTitleProps;
  branch: { list: readonly ShellBranch[]; current: string; onChange: (id: string) => void };
  user: ShellUser;
  /** Extra chrome buttons, such as the theme toggle. */
  tools?: ReactNode;
  /** Connection state shown at the start of the status bar. */
  connection?: ReactNode;
  /** Page actions at the end of the toolbar, such as "Thêm chi nhánh". */
  actions?: ReactNode;
  children: ReactNode;
};

/** The admin frame from the a00 mock: chrome, section sidebar, page toolbar and status bar. */
export function AdminShell(props: AdminShellProps): ReactNode {
  const { nav, page, branch, user, tools, connection, actions, children } = props;
  const flush = page.contentLayout === 'flush';
  const [rail, setRail] = useState(false);
  const current = branch.list.find((item) => item.id === branch.current);
  return (
    <div className={cx(styles.shell, rail && styles.rail)}>
      <ShellChrome
        rail={rail}
        onToggleRail={() => {
          setRail((value) => !value);
        }}
        branch={{ list: branch.list, current, onChange: branch.onChange }}
        user={user}
        tools={tools}
      />
      <div className={styles.side}>
        <Sidebar
          label={t('shell.nav')}
          sections={nav.sections}
          value={nav.current}
          footer={
            nav.posHref ? (
              <SidebarLink href={nav.posHref} label={t('shell.openPos')} icon="cart" />
            ) : undefined
          }
        />
      </div>
      <main className={cx(styles.main, flush && styles.fixedToolbar)}>
        <Toolbar className={styles.toolbar} leading={<PageTitle {...page} />} trailing={actions} />
        <div className={cx(styles.content, flush && styles.flush)}>{children}</div>
      </main>
      <footer className={styles.status}>
        {connection}
        <span>{current?.name}</span>
        <span className={styles.spacer} />
        <span>{t('shell.timezone')}</span>
      </footer>
    </div>
  );
}
