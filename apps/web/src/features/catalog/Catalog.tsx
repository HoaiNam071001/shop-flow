import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { OptionGroupsPage } from './OptionGroupsPage';
import styles from './catalog.module.css';
import type { Access } from './data';

export function Catalog(access: Access): ReactNode {
  if (!access.manage) {
    return <p>{t('denied')}</p>;
  }
  return (
    <section className={styles.panel}>
      <OptionGroupsPage {...access} />
    </section>
  );
}
