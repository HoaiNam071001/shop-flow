import {
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
  useLayoutEffect,
} from 'react';

import { Button, type ButtonProps } from '@/components/Button/Button';
import { Divider } from '@/components/Divider/Divider';
import { Icon, type IconProps } from '@/components/Icon/Icon';
import { Kbd } from '@/components/Kbd/Kbd';
import { cx } from '@/lib/cx';
import { moveFocus } from '@/lib/moveFocus';

type Action = {
  label: string;
  icon?: IconProps['name'];
  shortcut?: string;
  danger?: boolean;
  onSelect?: () => void;
};

export type MenuProps = Pick<ButtonProps, 'variant' | 'size'> & {
  label: string;
  items: readonly (Action | { divider: true })[];
  defaultOpen?: boolean;
  /** Which edge of the button the list lines up with; `end` for a menu near the right edge. */
  align?: 'start' | 'end';
};

function useMenu(defaultOpen: boolean) {
  const [open, setOpen] = useState(defaultOpen);
  const root = useRef<HTMLDivElement>(null);
  const fromEnd = useRef(false);
  function close(): void {
    setOpen(false);
    root.current?.querySelector('button')?.focus();
  }
  function show(last: boolean): void {
    fromEnd.current = last;
    setOpen(true);
  }
  useLayoutEffect(() => {
    if (!open) {
      return undefined;
    }
    const items = root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]');
    if (items) {
      items[fromEnd.current ? items.length - 1 : 0]?.focus();
    }
    function outside(event: PointerEvent): void {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
    };
  }, [open]);
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.defaultPrevented) {
      return;
    }
    if (open && event.key === 'Tab') {
      close();
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close();
    }
    if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      show(event.key === 'ArrowUp');
    }
  }
  return { open, root, close, show, setOpen, onKeyDown };
}

function renderItem(
  item: MenuProps['items'][number],
  previous: MenuProps['items'][number] | undefined,
  close: () => void,
  index: number,
): ReactNode {
  if ('divider' in item) {
    return null;
  }
  return (
    <li key={`${String(index)}-${item.label}`} role="none">
      {previous && 'divider' in previous ? <Divider /> : null}
      <button
        type="button"
        role="menuitem"
        tabIndex={-1}
        onMouseDown={(event) => {
          // Safari does not focus buttons on click; keep focus in the menu so onBlur does not close it early.
          event.preventDefault();
        }}
        className={cx('sf-menu-item', item.danger && 'is-danger')}
        onClick={() => {
          close();
          item.onSelect?.();
        }}
      >
        {item.icon ? <Icon name={item.icon} /> : null}
        <span className="sf-menu-label">{item.label}</span>{' '}
        {item.shortcut ? <Kbd>{item.shortcut}</Kbd> : null}
      </button>
    </li>
  );
}

type MenuListProps = Pick<MenuProps, 'label' | 'items' | 'align'> & {
  id: string;
  close: () => void;
};

function MenuList({ id, label, items, align, close }: MenuListProps): ReactNode {
  return (
    <ul
      className={cx('sf-menu', align === 'end' && 'is-end')}
      role="menu"
      id={id}
      aria-label={label}
      onKeyDown={moveFocus}
    >
      {items.map((item, index) => renderItem(item, items[index - 1], close, index))}
    </ul>
  );
}

export function Menu({
  label,
  items,
  defaultOpen = false,
  align = 'start',
  variant,
  size,
}: MenuProps): ReactNode {
  const id = useId();
  const { open, root, close, show, setOpen, onKeyDown } = useMenu(defaultOpen);
  return (
    <div
      className="sf-menu-wrap"
      ref={root}
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <Button
        size={size}
        variant={variant}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          if (open) {
            close();
          } else {
            show(false);
          }
        }}
      >
        {label}
        <Icon name="chevron-down" />
      </Button>
      {open ? <MenuList id={id} label={label} align={align} items={items} close={close} /> : null}
    </div>
  );
}
