import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
} from 'react';

import { IconButton } from '@/components/IconButton/IconButton';

export type DialogProps = {
  open: boolean;
  title: string;
  /** Accessible name of the close button, from i18n. */
  closeLabel: string;
  onClose: () => void;
  description?: string;
  footer?: ReactNode;
  children?: ReactNode;
  /** `lg`: a wide form such as a detail editor. */
  size?: 'md' | 'lg';
};

/** Moves focus into the dialog when it opens and back to the trigger when it closes. */
function useFocusOnOpen(open: boolean): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.focus();
    return () => {
      previous?.focus();
    };
  }, [open]);
  return ref;
}

function wrapFocus(event: KeyboardEvent<HTMLDivElement>): void {
  const dialog = event.currentTarget;
  const controls = Array.from(
    dialog.querySelectorAll<HTMLElement>(
      'button, input, select, textarea, a[href], [tabindex], [contenteditable="true"]',
    ),
  ).filter(
    (node) =>
      node.tabIndex >= 0 &&
      !node.matches(':disabled, [type="hidden"]') &&
      !node.closest('[hidden], [inert]'),
  );
  const first = controls[0] ?? dialog;
  const last = controls.at(-1) ?? dialog;
  const boundary = event.shiftKey ? first : last;
  if (document.activeElement === boundary || document.activeElement === dialog) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

function handleKey(onClose: () => void, event: KeyboardEvent<HTMLDivElement>): void {
  if (event.defaultPrevented) {
    return;
  }
  if (event.key === 'Tab') {
    wrapFocus(event);
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    onClose();
  }
}

function modalClass({ sheet, size }: { sheet?: boolean; size?: 'md' | 'lg' }): string {
  if (sheet) {
    return 'sf-sheet';
  }
  return size === 'lg' ? 'sf-modal sf-modal-lg' : 'sf-modal';
}

export function Dialog(props: DialogProps & { sheet?: boolean }): ReactNode {
  const { open, onClose, footer, children } = props;
  const titleId = useId();
  const dialogRef = useFocusOnOpen(open);
  if (!open) {
    return null;
  }
  const onBackdrop = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };
  return (
    <div
      className={props.sheet ? 'sf-overlay sf-sheet-wrap' : 'sf-overlay'}
      onMouseDown={onBackdrop}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={modalClass(props)}
        onKeyDown={(event) => {
          handleKey(onClose, event);
        }}
      >
        <div className="sf-modal-head">
          <div className="sf-modal-heading">
            <h2 id={titleId} className="sf-modal-title">
              {props.title}
            </h2>
            {props.description ? <p className="sf-modal-desc">{props.description}</p> : null}
          </div>
          <IconButton
            icon="x"
            variant="ghost"
            size="sm"
            label={props.closeLabel}
            onClick={onClose}
          />
        </div>
        {children ? <div className="sf-modal-body">{children}</div> : null}
        {footer ? <div className="sf-modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}
