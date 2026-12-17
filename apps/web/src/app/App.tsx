import { type ReactNode } from 'react';

import { useAuth, UserMenu } from '@/features/auth';
import { Catalog } from '@/features/catalog';
import { HealthBadge } from '@/features/health';
import { ThemeToggle } from '@/features/theme';
import { t } from '@/i18n';

import styles from './App.module.css';
import { Welcome } from './Welcome';
import { ROUTES, useRoute } from './routes';

export function App(): ReactNode {
  const route = useRoute();
  const { state } = useAuth();
  const adminRoutes = [
    ROUTES.categories,
    ROUTES.optionGroups,
    ROUTES.modifierGroups,
    ROUTES.priceBooks,
  ];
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
        {state.status === 'authenticated' &&
        (route.startsWith(ROUTES.products) || adminRoutes.includes(route)) ? (
          <Catalog
            key={route}
            route={route}
            token={state.session.accessToken}
            branchIds={state.session.user.grants.flatMap(({ branchId }) =>
              branchId ? [branchId] : [],
            )}
            manage={state.session.user.canManageCatalog === true}
            userId={state.session.user.id}
          />
        ) : (
          <Welcome />
        )}
      </main>
      <footer className={styles.statusbar}>
        <span>{t('health.label')}</span>
        <HealthBadge />
      </footer>
    </div>
  );
}
