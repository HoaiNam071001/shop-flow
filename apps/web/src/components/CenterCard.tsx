import { type ReactNode, useId } from 'react';

import { cx } from '@/lib/cx';

import styles from './CenterCard.module.css';

type CenterCardProps = {
  title: string;
  subtitle?: string;
  wide?: boolean;
  /** Tools pinned to the top-right corner of the page, such as the theme toggle. */
  corner?: ReactNode;
  children: ReactNode;
};

/** A page with one centered card: sign-in, workspace choice and error pages. */
export function CenterCard({
  title,
  subtitle,
  wide,
  corner,
  children,
}: CenterCardProps): ReactNode {
  const titleId = useId();
  return (
    <main className={styles.page}>
      {corner ? <div className={styles.corner}>{corner}</div> : null}
      <section className={cx(styles.card, wide === true && styles.wide)} aria-labelledby={titleId}>
        <div className={styles.head}>
          <span className={styles.logo} aria-hidden="true">
            S
          </span>
          <div>
            <h1 id={titleId} className={styles.title}>
              {title}
            </h1>
            {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
          </div>
        </div>
        {children}
      </section>
    </main>
  );
}
