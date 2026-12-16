import { type ButtonHTMLAttributes, type ReactNode } from 'react';

import { cx } from '@/lib/cx';

export type ButtonVariant = 'primary' | 'secondary' | 'tinted' | 'warning' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  block?: boolean;
  icon?: ReactNode;
};

type ClassOptions = Pick<ButtonProps, 'variant' | 'size' | 'block' | 'className'>;

function buttonClassName({ variant, size, block, className }: ClassOptions): string {
  return cx(
    'sf-btn',
    variant && variant !== 'secondary' && `sf-btn-${variant}`,
    size && size !== 'md' && `sf-btn-${size}`,
    block && 'sf-btn-block',
    className,
  );
}

/** Action button. Use at most one `primary` per screen. */
export function Button(props: ButtonProps): ReactNode {
  const { variant, size, loading, block, icon, className, disabled, children, ...rest } = props;
  const busy = loading === true;
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled === true || busy}
      aria-busy={busy || undefined}
      className={buttonClassName({ variant, size, block, className })}
    >
      {busy ? <span className="sf-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}
