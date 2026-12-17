import type { ReactNode } from 'react';
import { useId } from 'react';

import { moveFocus } from '@/lib/moveFocus';
import { useValue, type ValueProps } from '@/lib/useValue';
type Item = { id: string; label: string; count?: number; content?: ReactNode; disabled?: boolean };
export type TabsProps = ValueProps<string> & { items: readonly Item[] };
export function Tabs(props: TabsProps): ReactNode {
  const { items, label, disabled } = props;
  const base = useId();
  const first = items.find((item) => !item.disabled)?.id ?? '';
  const [value, change] = useValue(props, first);
  const active = items.some((item) => item.id === value && !item.disabled) ? value : first;
  function tab(item: Item): ReactNode {
    const selected = item.id === active;
    return (
      <button
        key={item.id}
        type="button"
        className="sf-tab"
        role="tab"
        id={base + '-tab-' + item.id}
        aria-controls={base + '-panel-' + item.id}
        aria-selected={selected}
        tabIndex={selected ? 0 : -1}
        disabled={disabled === true || item.disabled}
        onClick={() => {
          change(item.id);
        }}
      >
        {item.label}{' '}
        {item.count !== undefined ? <span className="sf-tab-count">{item.count}</span> : null}
      </button>
    );
  }
  return (
    <>
      <div className="sf-tabs" role="tablist" aria-label={label} onKeyDown={moveFocus}>
        {items.map(tab)}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          className="sf-tabpanel"
          id={base + '-panel-' + item.id}
          aria-labelledby={base + '-tab-' + item.id}
          hidden={item.id !== active}
          tabIndex={0}
        >
          {item.content}
        </div>
      ))}
    </>
  );
}
