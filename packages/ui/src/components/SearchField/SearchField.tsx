import type { ReactNode, InputHTMLAttributes } from 'react';
import { useEffect, useRef } from 'react';

import { Icon } from '@/components/Icon/Icon';
import { Kbd } from '@/components/Kbd/Kbd';
import { cx } from '@/lib/cx';
const delay = 300;
export type SearchFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onSearch'> &
  ({ label: string } | { label?: string; placeholder: string }) & {
    shortcut?: string;
    debounceMs?: number;
    onSearch?: (query: string, signal: AbortSignal) => void;
  };
function schedule(
  query: string,
  ms: number,
  search: NonNullable<SearchFieldProps['onSearch']>,
): () => void {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    search(query, controller.signal);
  }, ms);
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}

export function SearchField({
  label,
  shortcut,
  style,
  className,
  onChange,
  onSearch,
  debounceMs = delay,
  ...rest
}: SearchFieldProps): ReactNode {
  const cancel = useRef<() => void>(undefined);
  useEffect(
    () => () => {
      cancel.current?.();
    },
    [rest.disabled],
  );
  return (
    <div className="sf-control sf-search" style={style}>
      <Icon name="search" />
      <input
        {...rest}
        type="search"
        className={cx('sf-input', className)}
        aria-label={label ?? rest.placeholder}
        onChange={(event) => {
          const query = event.currentTarget.value;
          cancel.current?.();
          onChange?.(event);
          if (onSearch) {
            cancel.current = schedule(query, debounceMs, onSearch);
          }
        }}
      />
      {shortcut ? <Kbd>{shortcut}</Kbd> : null}
    </div>
  );
}
