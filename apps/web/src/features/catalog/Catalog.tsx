import { Alert } from '@shopflow/ui';
import { Fragment, type ReactNode } from 'react';
import { z } from 'zod';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { AdminShell } from './AdminShell';
import { CategoriesPage } from './CategoriesPage';
import { ModifierGroupsPage } from './ModifierGroupsPage';
import { OptionGroupsPage } from './OptionGroupsPage';
import { PriceBooksPage } from './PriceBooksPage';
import { ProductEditPage } from './ProductEditPage';
import { ProductListPage } from './ProductListPage';
import styles from './catalog.module.css';
import type { Access } from './data';
export function Catalog({ route, ...access }: Access & { route: string }): ReactNode {
  const id = z
    .string()
    .uuid()
    .safeParse(route.slice(ROUTES.edit('').length));
  const editing = route === ROUTES.create || (route.startsWith(ROUTES.edit('')) && id.success);
  const denied =
    !access.manage &&
    (editing ||
      [ROUTES.categories, ROUTES.optionGroups, ROUTES.modifierGroups, ROUTES.priceBooks].includes(
        route,
      ));
  return (
    <AdminShell route={route} manage={access.manage}>
      {/* Keyed by route so each page starts fresh, while the shell (and its focus) stays. */}
      <Fragment key={route}>
        {denied ? (
          <Alert tone="danger">{t('denied')}</Alert>
        ) : (
          page(route, access, editing, id.data)
        )}
      </Fragment>
    </AdminShell>
  );
}
/** Pages already built on @shopflow/ui render bare; the rest keep the legacy panel styles. */
function page(route: string, access: Access, editing: boolean, id: string | undefined): ReactNode {
  if (!editing && !LEGACY_ROUTES.has(route)) {
    return <ProductListPage {...access} />;
  }
  return <section className={styles.panel}>{content(route, access, id)}</section>;
}
const LEGACY_ROUTES = new Set([
  ROUTES.categories,
  ROUTES.modifierGroups,
  ROUTES.optionGroups,
  ROUTES.priceBooks,
]);
function content(route: string, access: Access, id: string | undefined): ReactNode {
  switch (route) {
    case ROUTES.categories:
      return <CategoriesPage {...access} />;
    case ROUTES.modifierGroups:
      return <ModifierGroupsPage {...access} />;
    case ROUTES.optionGroups:
      return <OptionGroupsPage {...access} />;
    case ROUTES.priceBooks:
      return <PriceBooksPage {...access} />;
    default:
      return <ProductEditPage {...access} id={id} />;
  }
}
