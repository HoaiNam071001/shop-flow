import type { ReactNode } from 'react';

import { Icon, type IconProps } from '@/components/Icon/Icon';

export type EmptyStateProps = {
  icon?: IconProps['name'];
  title: string;
  description?: string;
  action?: ReactNode;
};

export function EmptyState({
  icon = 'box',
  title,
  description,
  action,
}: EmptyStateProps): ReactNode {
  return (
    <div className="sf-empty">
      <span className="sf-empty-mark">
        <Icon name={icon} />
      </span>
      <div className="sf-empty-title">{title}</div>
      {description ? <div className="sf-empty-description">{description}</div> : null}
      {action != null ? <div className="sf-empty-action">{action}</div> : null}
    </div>
  );
}
