import { Badge, Button } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { useAuth, UserMenu } from '@/features/auth';
import { Catalog } from '@/features/catalog';
import { HealthBadge } from '@/features/health';
import { ThemeToggle } from '@/features/theme';
import { t } from '@/i18n';

import styles from './App.module.css';
import { ROUTES, useRoute } from './routes';

export function App(): ReactNode {
  const route = useRoute();
  const { state } = useAuth();
  return (
    <div className={styles.shell}>
      <header className={styles.titlebar}>
        <span className={styles.logo} aria-hidden="true">
          S
        </span>
        <span className={styles.name}>{t('app.name')}</span>
        <span className={styles.spacer} />
        <a href={ROUTES.home}>{t('home')}</a>
        <a href={ROUTES.products}>{t('products')}</a>
        <UserMenu />
        <ThemeToggle />
      </header>
      <main className={styles.main}>
        {state.status === 'authenticated' && route.startsWith(ROUTES.products) ? (
          <Catalog
            key={route}
            route={route}
            token={state.session.accessToken}
            manage={state.session.user.canManageCatalog === true}
            userId={state.session.user.id}
          />
        ) : (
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
        )}
      </main>
      <footer className={styles.statusbar}>
        <span>{t('health.label')}</span>
        <HealthBadge />
      </footer>
    </div>
  );
}
