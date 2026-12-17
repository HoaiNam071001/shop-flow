import { Badge, Button } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './App.module.css';
export function Welcome(): ReactNode {
  return (
    <section className={styles.card} aria-labelledby="welcome-title">
      <h1 id="welcome-title" className={styles.title}>
        {t('demo.title')}
      </h1>
      <p className={styles.text}>{t('demo.description')}</p>
      <div className={styles.row}>
        <Button variant="primary" size="lg">
          {t('demo.primary')}
        </Button>
        <Button size="lg">{t('demo.kitchen')}</Button>
        <Button size="lg">{t('demo.secondary')}</Button>
        <Badge tone="warning">{t('demo.badge')}</Badge>
      </div>
    </section>
  );
}
