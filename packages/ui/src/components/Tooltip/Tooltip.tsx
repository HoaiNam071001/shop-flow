import { cloneElement, type ReactElement, type ReactNode, useEffect, useId, useState } from 'react';

export type TooltipProps = {
  label: string;
  open?: boolean;
  children: ReactElement<{ 'aria-describedby'?: string }>;
};

function useTooltip(open?: boolean) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const visible = !dismissed && (open ?? (hover || focus));
  useEffect(() => {
    if (!visible) {
      return undefined;
    }
    function dismiss(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault();
        setDismissed(true);
      }
    }
    document.addEventListener('keydown', dismiss, true);
    return () => {
      document.removeEventListener('keydown', dismiss, true);
    };
  }, [visible]);
  return {
    visible,
    onMouseEnter: () => {
      setHover(true);
      setDismissed(false);
    },
    onMouseLeave: () => {
      setHover(false);
    },
    onFocus: () => {
      setFocus(true);
      setDismissed(false);
    },
    onBlur: () => {
      setFocus(false);
    },
  };
}

export function Tooltip({ label, open, children }: TooltipProps): ReactNode {
  const id = useId();
  const { visible, ...events } = useTooltip(open);
  const description = children.props['aria-describedby'];
  const ids = [description, id].filter(Boolean).join(' ');
  return (
    <span className="sf-tip-wrap" {...events}>
      {cloneElement(children, { 'aria-describedby': visible ? ids : description })}
      {visible ? (
        <span className="sf-tip" id={id} role="tooltip">
          {label}
        </span>
      ) : null}
    </span>
  );
}
