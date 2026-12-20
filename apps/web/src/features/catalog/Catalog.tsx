import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { OptionGroupsPage } from './OptionGroupsPage';
import { PriceBooksPage } from './PriceBooksPage';
import styles from './catalog.module.css';
import type { Access } from './data';

export function Catalog({ route, ...access }: Access & { route: string }): ReactNode {
  if (!access.manage) {
    return <p>{t('denied')}</p>;
  }
  return (
    <section className={styles.panel}>
      {route === ROUTES.optionGroups ? (
        <OptionGroupsPage {...access} />
      ) : (
        <PriceBooksPage {...access} />
      )}
    </section>
  );
}
