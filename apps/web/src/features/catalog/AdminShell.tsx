import { Sidebar, type IconProps } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t, type MessageKey } from '@/i18n';

import styles from './admin.module.css';

type NavItem = { route: string; label: MessageKey; icon: IconProps['name']; manageOnly: boolean };

const NAV_ITEMS: readonly NavItem[] = [
  { route: ROUTES.products, label: 'products', icon: 'box', manageOnly: false },
  { route: ROUTES.categories, label: 'category', icon: 'store', manageOnly: true },
  { route: ROUTES.optionGroups, label: 'groups', icon: 'settings', manageOnly: true },
  { route: ROUTES.modifierGroups, label: 'modifierGroups', icon: 'plus', manageOnly: true },
  { route: ROUTES.priceBooks, label: 'books', icon: 'receipt', manageOnly: true },
];

/** Product create and edit pages belong to the Products section. */
function activeRoute(route: string): string {
  const underProducts = route === ROUTES.products || route.startsWith(`${ROUTES.products}/`);
  return underProducts ? ROUTES.products : route;
}

type AdminShellProps = { route: string; manage: boolean; children: ReactNode };

/** Admin layout for the catalog: section sidebar on the left, page content on the right. */
export function AdminShell({ route, manage, children }: AdminShellProps): ReactNode {
  const items = NAV_ITEMS.filter((item) => manage || !item.manageOnly).map((item) => ({
    id: item.route,
    href: item.route,
    label: t(item.label),
    icon: item.icon,
  }));
  return (
    <div className={styles.layout}>
      <div className={styles.sidebar}>
        <Sidebar label={t('catalog.nav')} sections={[{ items }]} value={activeRoute(route)} />
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
