import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
} from 'react';

export type ModalProps = {
  open: boolean;
  title: string;
  /** Accessible name of the close button, from i18n. */
  closeLabel: string;
  onClose: () => void;
  description?: string;
  footer?: ReactNode;
  children?: ReactNode;
};

type HeaderProps = Pick<ModalProps, 'title' | 'description' | 'closeLabel' | 'onClose'> & {
  titleId: string;
};

function ModalHeader({ title, titleId, description, closeLabel, onClose }: HeaderProps): ReactNode {
  return (
    <div className="sf-modal-head">
      <div className="sf-modal-heading">
        <h2 id={titleId} className="sf-modal-title">
          {title}
        </h2>
        {description ? <p className="sf-modal-desc">{description}</p> : null}
      </div>
      <button
        type="button"
        className="sf-iconbtn sf-iconbtn-ghost"
        aria-label={closeLabel}
        onClick={onClose}
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}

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

/** Centered dialog for confirmations and focused tasks. Closes on Escape, the X or the backdrop. */
export function Modal(props: ModalProps): ReactNode {
  const { open, onClose, footer, children } = props;
  const titleId = useId();
  const dialogRef = useFocusOnOpen(open);
  if (!open) {
    return null;
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      onClose();
    }
  };
  const onBackdrop = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };
  return (
    <div className="sf-overlay" onMouseDown={onBackdrop}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="sf-modal"
        onKeyDown={onKeyDown}
      >
        <ModalHeader {...props} titleId={titleId} />
        {children ? <div className="sf-modal-body">{children}</div> : null}
        {footer ? <div className="sf-modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}
