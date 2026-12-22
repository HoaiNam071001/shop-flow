import type { ReactNode } from 'react';

import styles from './stations.module.css';

/** The station's colour, decorative: the name always goes with it. The colour is shop data. */
export function ColorDot({ color }: { color: string }): ReactNode {
  return <span className={styles.dot} style={{ background: color }} aria-hidden="true" />;
}
