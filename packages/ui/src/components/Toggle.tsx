import type { InputHTMLAttributes, ReactNode } from 'react';

import { Icon } from '@/components/Icon/Icon';
import { cx } from '@/lib/cx';
export type ToggleProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'role' | 'children'
> &
  ({ label: string } | { label?: never; 'aria-label': string });
export function Toggle({
  label,
  className,
  switchRole,
  ...rest
}: ToggleProps & { switchRole?: boolean }): ReactNode {
  return (
    <label className={cx(switchRole ? 'sf-switch' : 'sf-check', className)}>
      <input {...rest} type="checkbox" role={switchRole ? 'switch' : undefined} />
      {switchRole ? (
        <span className="sf-track" />
      ) : (
        <span className="sf-box">
          <Icon name="check" />
        </span>
      )}
      {label ? <span>{label}</span> : null}
    </label>
  );
}
