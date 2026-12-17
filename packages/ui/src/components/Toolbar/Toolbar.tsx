import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '@/lib/cx';

export type ToolbarProps = Omit<ComponentPropsWithoutRef<'header'>, 'title'> & {
  title?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
};

export function Toolbar({
  title,
  leading,
  trailing,
  children,
  className,
  ...rest
}: ToolbarProps): ReactNode {
  return (
    <header {...rest} className={cx('sf-toolbar', className)}>
      {leading}
      {title ? <span className="sf-toolbar-title">{title}</span> : null}
      {children}
      <span className="sf-toolbar-spacer" />
      {trailing}
    </header>
  );
}
