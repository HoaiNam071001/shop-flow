import { Fragment, type CSSProperties, type ReactNode } from 'react';

import { Icon, type IconProps } from '@/components/Icon/Icon';
import { useValue, type ValueProps } from '@/lib/useValue';

export type SidebarItem = {
  id: string;
  label: string;
  count?: number;
  color?: string;
  glyph?: string;
  icon?: IconProps['name'];
  /** Render the item as a navigation link to this URL instead of a button. */
  href?: string;
};

export type SidebarProps = ValueProps<string> & {
  sections: readonly { title?: string; items: readonly SidebarItem[] }[];
  footer?: ReactNode;
  style?: CSSProperties;
};

function mark(item: SidebarItem): ReactNode {
  if (item.color) {
    return (
      <span className="sf-side-glyph" style={{ backgroundColor: item.color }} aria-hidden="true">
        {item.glyph ?? item.label.charAt(0)}
      </span>
    );
  }
  return item.icon ? <Icon name={item.icon} /> : null;
}

type SideItemProps = {
  item: SidebarItem;
  current: boolean;
  disabled?: boolean;
  onSelect: (id: string) => void;
};

function SideItem({ item, current, disabled, onSelect }: SideItemProps): ReactNode {
  const body = (
    <>
      {mark(item)}
      <span className="sf-side-label">{item.label}</span>{' '}
      {item.count !== undefined ? <span className="sf-side-count">{item.count}</span> : null}
    </>
  );
  const select = (): void => {
    onSelect(item.id);
  };
  if (item.href !== undefined) {
    return (
      <a
        href={item.href}
        className="sf-side-item"
        aria-current={current ? 'page' : undefined}
        onClick={select}
      >
        {body}
      </a>
    );
  }
  return (
    <button
      type="button"
      className="sf-side-item"
      aria-current={current ? 'true' : undefined}
      disabled={disabled}
      onClick={select}
    >
      {body}
    </button>
  );
}

export function Sidebar(props: SidebarProps): ReactNode {
  const { label, sections, footer, style, disabled } = props;
  const [value, change] = useValue(props, '');
  return (
    <nav className="sf-side" aria-label={label} style={style}>
      {sections.map(({ title, items }, index) => (
        <Fragment key={`${String(index)}-${title ?? ''}`}>
          {title ? <div className="sf-side-title">{title}</div> : null}
          {items.map((item) => (
            <SideItem
              key={item.id}
              item={item}
              current={item.id === value}
              disabled={disabled}
              onSelect={change}
            />
          ))}
        </Fragment>
      ))}
      {footer != null ? <div className="sf-side-footer">{footer}</div> : null}
    </nav>
  );
}

export type SidebarLinkProps = Pick<SidebarItem, 'label' | 'icon'> & { href: string };

/** A standalone sidebar link, for the footer slot (for example "open POS"). */
export function SidebarLink({ href, label, icon }: SidebarLinkProps): ReactNode {
  return (
    <SideItem item={{ id: href, label, icon, href }} current={false} onSelect={() => undefined} />
  );
}
