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
  useEffect(() => {
    if (closed) {
      return undefined;
    }
    function escape(event: KeyboardEvent): void {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }
      const active =
        document.activeElement?.closest('.sf-toast') ??
        Array.from(document.querySelectorAll('.sf-toast')).at(-1);
      if (active === root.current) {
        event.preventDefault();
        close();
      }
    }
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('keydown', escape);
    };
  }, [closed]);
  return { closed, close, previousRef, root, setFocused, setHovered };
}

/** Mount one toast per notification. Notifications never take focus on arrival. */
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
      role={tone === 'danger' ? 'alert' : 'status'}
      aria-live={tone === 'danger' ? 'assertive' : 'polite'}
      aria-atomic="true"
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
