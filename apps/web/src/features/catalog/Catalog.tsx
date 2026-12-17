import type { ReactNode } from 'react';
import { z } from 'zod';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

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
  return (
    <section className={styles.panel}>
      {!editing ? <ProductListPage {...access} /> : null}
      {editing && access.manage ? <ProductEditPage {...access} id={id.data} /> : null}
      {editing && !access.manage ? <p>{t('denied')}</p> : null}
    </section>
  );
}
