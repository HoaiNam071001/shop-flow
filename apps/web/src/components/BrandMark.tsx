import { type ReactNode } from 'react';

import { cx } from '@/lib/cx';

import styles from './BrandMark.module.css';

/** The ShopFlow square logo. Decorative: the product name is always written next to it. */
export function BrandMark({ large }: { large?: boolean }): ReactNode {
  return (
    <span className={cx(styles.mark, large === true && styles.large)} aria-hidden="true">
      S
    </span>
  );
}
