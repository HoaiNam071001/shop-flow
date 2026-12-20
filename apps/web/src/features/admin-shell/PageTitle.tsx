import { type ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './admin-shell.module.css';

export type PageTitleProps = { title: string; crumb: ReactNode; contentLayout?: 'flush' };

/** Breadcrumb and page heading at the start of the admin toolbar. */
export function PageTitle({ title, crumb }: PageTitleProps): ReactNode {
  return (
    <div className={styles.pageTitle}>
      <nav className={styles.crumbs} aria-label={t('shell.breadcrumb')}>
        {crumb}
      </nav>
      <h1 className={styles.title}>{title}</h1>
    </div>
  );
}
