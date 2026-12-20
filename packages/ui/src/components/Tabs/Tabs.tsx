import type { ReactNode } from 'react';
import { useId } from 'react';

import { moveFocus } from '@/lib/moveFocus';
import { useValue, type ValueProps } from '@/lib/useValue';
type Item = {
  id: string;
  label: string;
  count?: number;
  error?: string;
  content?: ReactNode;
  disabled?: boolean;
};
export type TabsProps = ValueProps<string> & { items: readonly Item[] };
type TabContext = {
  base: string;
  active: string;
  disabled?: boolean;
  change: (id: string) => void;
};
function renderTab(item: Item, { base, active, disabled, change }: TabContext): ReactNode {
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
      aria-description={item.error}
      tabIndex={selected ? 0 : -1}
      disabled={disabled === true || item.disabled}
      onClick={() => {
        change(item.id);
      }}
    >
      {item.label} {item.error ? <span className="sf-tab-error" aria-hidden="true" /> : null}
      {item.count !== undefined ? <span className="sf-tab-count">{item.count}</span> : null}
    </button>
  );
}
export function Tabs(props: TabsProps): ReactNode {
  const { items, label, disabled } = props;
  const base = useId();
  const first = items.find((item) => !item.disabled)?.id ?? '';
  const [value, change] = useValue(props, first);
  const active = items.some((item) => item.id === value && !item.disabled) ? value : first;
  return (
    <>
      <div className="sf-tabs" role="tablist" aria-label={label} onKeyDown={moveFocus}>
        {items.map((item) => renderTab(item, { base, active, disabled, change }))}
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
