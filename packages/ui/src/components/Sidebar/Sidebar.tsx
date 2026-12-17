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

export function Sidebar(props: SidebarProps): ReactNode {
  const { label, sections, footer, style, disabled } = props;
  const [value, change] = useValue(props, '');
  function renderItem(item: SidebarItem): ReactNode {
    return (
      <button
        key={item.id}
        type="button"
        className="sf-side-item"
        aria-current={item.id === value ? 'true' : undefined}
        disabled={disabled}
        onClick={() => {
          change(item.id);
        }}
      >
        {mark(item)}
        <span className="sf-side-label">{item.label}</span>{' '}
        {item.count !== undefined ? <span className="sf-side-count">{item.count}</span> : null}
      </button>
    );
  }
  return (
    <nav className="sf-side" aria-label={label} style={style}>
      {sections.map(({ title, items }, index) => (
        <Fragment key={`${String(index)}-${title ?? ''}`}>
          {title ? <div className="sf-side-title">{title}</div> : null}
          {items.map(renderItem)}
        </Fragment>
      ))}
      {footer != null ? <div className="sf-side-footer">{footer}</div> : null}
    </nav>
  );
}
