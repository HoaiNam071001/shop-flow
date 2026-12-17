import type { ReactNode } from 'react';

import { cx } from '@/lib/cx';

export type SkeletonProps = {
  width?: number | string;
  height?: number;
  round?: boolean;
};

export function Skeleton({ width, height, round }: SkeletonProps): ReactNode {
  return (
    <span
      className={cx('sf-skel', round && 'sf-skel-round')}
      aria-hidden="true"
      style={{ width, height }}
    />
  );
}
