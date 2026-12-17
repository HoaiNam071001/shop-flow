import { type ReactNode } from 'react';

import { cx } from '@/lib/cx';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export type BadgeProps = {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
};

/** One or two words of status. Tone carries a fixed meaning, never decoration. */
export function Badge({ tone = 'neutral', dot = false, children }: BadgeProps): ReactNode {
  return (
    <span className={cx('sf-badge', `sf-tone-${tone}`)}>
      {dot ? <span className="sf-badge-dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
