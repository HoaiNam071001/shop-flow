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
export function Catalog({ route, ...access }: Access & { route: string }): ReactNode {
  const id = z
    .string()
    .uuid()
    .safeParse(route.slice(ROUTES.edit('').length));
  const editing = route === ROUTES.create || (route.startsWith(ROUTES.edit('')) && id.success);
  if (
    !access.manage &&
    (editing ||
      [ROUTES.categories, ROUTES.optionGroups, ROUTES.modifierGroups, ROUTES.priceBooks].includes(
        route,
      ))
  ) {
    return <p>{t('denied')}</p>;
  }
  return (
    <section className={styles.panel}>
      {access.manage ? (
        <nav className={styles.row}>
          <a href={ROUTES.categories}>{t('category')}</a>
          <a href={ROUTES.optionGroups}>{t('groups')}</a>
          <a href={ROUTES.modifierGroups}>{t('modifierGroups')}</a>
          <a href={ROUTES.priceBooks}>{t('books')}</a>
        </nav>
      ) : null}
      {content(route, access, editing, id.data)}
    </section>
  );
}
function content(route: string, access: Access, editing: boolean, id: string | undefined) {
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
      return editing ? <ProductEditPage {...access} id={id} /> : <ProductListPage {...access} />;
  }
}
