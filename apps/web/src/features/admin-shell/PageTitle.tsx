import { type ReactNode } from 'react';

import styles from './admin-shell.module.css';

export type PageTitleProps = { title: string; crumb: ReactNode };

/** Breadcrumb and page heading at the start of the admin toolbar. */
export function PageTitle({ title, crumb }: PageTitleProps): ReactNode {
  return (
    <div>
      <div className={styles.crumbs}>{crumb}</div>
      <h1 className={styles.title}>{title}</h1>
    </div>
  );
}
