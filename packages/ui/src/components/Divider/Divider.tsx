import type { ReactNode, ComponentPropsWithoutRef } from 'react';

import { cx } from '@/lib/cx';
export type DividerProps = ComponentPropsWithoutRef<'hr'>;
export function Divider({ className, ...rest }: DividerProps): ReactNode {
  return <hr {...rest} className={cx('sf-divider', className)} />;
}
