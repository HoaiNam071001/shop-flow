import type { ReactNode, ComponentPropsWithoutRef } from 'react';

import { cx } from '@/lib/cx';
export type CardProps = Omit<ComponentPropsWithoutRef<'section'>, 'title'> & {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  flush?: boolean;
};
export function Card({
  title,
  subtitle,
  actions,
  flush,
  children,
  className,
  ...rest
}: CardProps): ReactNode {
  return (
    <section {...rest} className={cx('sf-card', className)}>
      {(title ?? subtitle ?? actions) !== undefined ? (
        <div className="sf-card-head">
          <div className="sf-card-heading">
            {title !== undefined ? <h3 className="sf-card-title">{title}</h3> : null}
            {subtitle !== undefined ? <div className="sf-card-sub">{subtitle}</div> : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className={flush ? undefined : 'sf-card-body'}>{children}</div>
    </section>
  );
}
