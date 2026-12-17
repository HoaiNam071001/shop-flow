import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { Tone } from '@/components/Badge/Badge';
import { Icon, type IconProps } from '@/components/Icon/Icon';
import { IconButton } from '@/components/IconButton/IconButton';

const durationMs = 4000;
const icons: Record<Tone, IconProps['name']> = {
  info: 'bell',
  success: 'check',
  warning: 'alert',
  danger: 'alert',
  neutral: 'info',
};

export type ToastProps = {
  tone?: Tone;
  title: string;
  description?: string;
  action?: ReactNode;
  closeLabel: string;
  onClose?: () => void;
};

function useToast({ tone, onClose, title, description }: ToastProps) {
  const [closed, setClosed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const previousRef = useRef<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const callback = useRef(onClose);
  useLayoutEffect(() => {
    callback.current = onClose;
  }, [onClose]);
  function close(): void {
    if (root.current?.contains(document.activeElement)) {
      previousRef.current?.focus();
    }
    setClosed(true);
    callback.current?.();
  }
  const paused = closed || focused || hovered || tone === 'danger';
  useEffect(() => {
    if (paused) {
      return undefined;
    }
    const timer = setTimeout(close, durationMs);
    return () => {
      clearTimeout(timer);
    };
  }, [paused, title, description, tone]);
  return { closed, close, previousRef, root, setFocused, setHovered };
}

export type ToastRegionProps = { label: string; children?: ReactNode };

/**
 * Keep this mounted for the whole session and render toasts inside it: the live region must
 * exist before its content changes, or screen readers skip the announcement.
 */
export function ToastRegion({ label, children }: ToastRegionProps): ReactNode {
  return (
    <div className="sf-toast-stack" role="region" aria-label={label} aria-live="polite">
      {children}
    </div>
  );
}

/** Mount one toast per notification inside a ToastRegion. It never takes focus on arrival. A closed toast stays closed: remount it with a new key to show it again. Esc closes it only while focus is inside. */
export function Toast(props: ToastProps): ReactNode {
  const { tone = 'info', title, description, action, closeLabel } = props;
  const { closed, close, previousRef, root, setFocused, setHovered } = useToast(props);
  if (closed) {
    return null;
  }
  return (
    <div
      className="sf-toast"
      ref={root}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault();
          close();
        }
      }}
      onMouseEnter={() => {
        setHovered(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
      }}
      onFocus={(event) => {
        const from = event.relatedTarget;
        if (from instanceof HTMLElement && !event.currentTarget.contains(from)) {
          previousRef.current = from;
        }
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
    >
      <span className={`sf-toast-mark sf-fill-${tone}`}>
        <Icon name={icons[tone]} />
      </span>
      <div className="sf-toast-body">
        <div className="sf-toast-title">{title}</div>
        {description ? <div className="sf-toast-desc">{description}</div> : null}
      </div>
      {action}
      <IconButton icon="x" label={closeLabel} variant="ghost" size="sm" onClick={close} />
    </div>
  );
}
