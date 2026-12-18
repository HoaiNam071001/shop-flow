import { Icon, Sidebar, Toolbar, type SidebarProps } from '@shopflow/ui';
import { type ReactNode, useState } from 'react';

import { t } from '@/i18n';
import { cx } from '@/lib/cx';

import { type ShellBranch } from './BranchSwitcher';
import { ShellChrome } from './ShellChrome';
import { type ShellUser } from './UserMenu';
import styles from './admin-shell.module.css';

export type AdminShellProps = {
  nav: { sections: SidebarProps['sections']; current: string; posHref?: string };
  page: { title: string; crumb: string };
  branch: { list: readonly ShellBranch[]; current: string; onChange: (id: string) => void };
  user: ShellUser;
  /** Extra chrome buttons, such as the theme toggle. */
  tools?: ReactNode;
  /** Connection state shown at the start of the status bar. */
  connection?: ReactNode;
  children: ReactNode;
};

/** The admin frame from the a00 mock: chrome, section sidebar, page toolbar and status bar. */
export function AdminShell(props: AdminShellProps): ReactNode {
  const { nav, page, branch, user, tools, connection, children } = props;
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
          footer={nav.posHref ? <PosLink href={nav.posHref} /> : undefined}
        />
      </div>
      <main className={styles.main}>
        <Toolbar leading={<PageTitle {...page} />} />
        <div className={styles.content}>{children}</div>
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

function PageTitle({ title, crumb }: AdminShellProps['page']): ReactNode {
  return (
    <div>
      <div className={styles.crumbs}>{crumb}</div>
      <h1 className={styles.title}>{title}</h1>
    </div>
  );
}

function PosLink({ href }: { href: string }): ReactNode {
  return (
    <a className="sf-side-item" href={href}>
      <Icon name="cart" />
      <span className="sf-side-label">{t('shell.openPos')}</span>
    </a>
  );
}
