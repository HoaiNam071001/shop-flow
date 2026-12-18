import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '@/lib/cx';

export type ToolbarProps = Omit<ComponentPropsWithoutRef<'header'>, 'title'> & {
  title?: string;
  /** Render the title as a page heading instead of plain text. */
  titleAs?: 'h1' | 'h2' | 'h3';
  leading?: ReactNode;
  trailing?: ReactNode;
};

export function Toolbar({
  title,
  titleAs,
  leading,
  trailing,
  children,
  className,
  ...rest
}: ToolbarProps): ReactNode {
  const TitleTag = titleAs ?? 'span';
  return (
    <header {...rest} className={cx('sf-toolbar', className)}>
      {leading}
      {title ? <TitleTag className="sf-toolbar-title">{title}</TitleTag> : null}
      {children}
      <span className="sf-toolbar-spacer" />
      {trailing}
    </header>
  );
}
