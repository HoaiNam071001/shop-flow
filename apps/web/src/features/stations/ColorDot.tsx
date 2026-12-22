import type { StationColor } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { cx } from '@/lib/cx';

import styles from './stations.module.css';

/** The station's colour, decorative: the name always goes with it. */
export function ColorDot({ color }: { color: StationColor }): ReactNode {
  return <span className={cx(styles.dot, styles[color])} aria-hidden="true" />;
}
