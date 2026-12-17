import type { ReactNode } from 'react';

import type { Tone } from '@/components/Badge/Badge';
import { Icon, type IconProps } from '@/components/Icon/Icon';

const icons: Record<Tone, IconProps['name']> = {
  info: 'info',
  success: 'success',
  warning: 'alert',
  danger: 'alert',
  neutral: 'info',
};

export type AlertProps = {
  tone?: Tone;
  title?: string;
  action?: ReactNode;
  children?: ReactNode;
};

export function Alert({ tone = 'info', title, action, children }: AlertProps): ReactNode {
  return (
    <div className={`sf-alert sf-tone-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon name={icons[tone]} />
      <div className="sf-alert-body">
        {title ? <div className="sf-alert-title">{title}</div> : null}
        {children}
      </div>
      {action}
    </div>
  );
}
