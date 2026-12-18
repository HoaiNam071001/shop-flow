import type { ReactNode } from 'react';
import { z } from 'zod';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { CategoriesPage } from './CategoriesPage';
import { ModifierGroupsPage } from './ModifierGroupsPage';
import { OptionGroupsPage } from './OptionGroupsPage';
import { PriceBooksPage } from './PriceBooksPage';
import { ProductEditPage } from './ProductEditPage';
import { ProductListPage } from './ProductListPage';
import styles from './catalog.module.css';
import type { Access } from './data';

const MANAGE_ROUTES = [
  ROUTES.categories,
  ROUTES.optionGroups,
  ROUTES.modifierGroups,
  ROUTES.priceBooks,
];

/**
 * Catalog screens inside the admin shell. The app's access check (app/screens.ts) decides who
 * reaches each route; the edit screens also refuse a user without `manage`, in case of a stale link.
 */
export function Catalog({ route, ...access }: Access & { route: string }): ReactNode {
  const editing = route === ROUTES.create || route.startsWith(ROUTES.edit(''));
  if (!access.manage && (editing || MANAGE_ROUTES.includes(route))) {
    return <p>{t('denied')}</p>;
  }
  return <section className={styles.panel}>{content(route, access)}</section>;
}

function content(route: string, access: Access): ReactNode {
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
      return productPage(route, access);
  }
}

function productPage(route: string, access: Access): ReactNode {
  if (route === ROUTES.create) {
    return <ProductEditPage {...access} id={undefined} />;
  }
  const id = z
    .string()
    .uuid()
    .safeParse(route.slice(ROUTES.edit('').length));
  return id.success ? (
    <ProductEditPage {...access} id={id.data} />
  ) : (
    <ProductListPage {...access} />
  );
}
