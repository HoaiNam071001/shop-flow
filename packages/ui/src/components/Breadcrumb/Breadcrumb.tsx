import type { ReactNode } from 'react';

import { Icon } from '@/components/Icon/Icon';

export type BreadcrumbProps = {
  label: string;
  items: readonly { label: string; href?: string }[];
};

export function Breadcrumb({ label, items }: BreadcrumbProps): ReactNode {
  return (
    <nav aria-label={label}>
      <ol className="sf-crumbs">
        {items.map((item, index) => {
          const current = index === items.length - 1;
          return (
            <li key={`${String(index)}-${item.label}`}>
              {index > 0 ? <Icon name="chevron-right" /> : null}
              {!current && item.href ? (
                <a href={item.href}>{item.label}</a>
              ) : (
                <span aria-current={current ? 'page' : undefined}>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
