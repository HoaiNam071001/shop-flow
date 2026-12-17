import { type ReactNode } from 'react';

import { useAuth, UserMenu } from '@/features/auth';
import { Catalog } from '@/features/catalog';
import { HealthBadge } from '@/features/health';
import { Kds } from '@/features/kds';
import { Pos } from '@/features/pos';
import { ThemeToggle } from '@/features/theme';
import { t } from '@/i18n';

import styles from './App.module.css';
import { Welcome } from './Welcome';
import { ROUTES, useRoute } from './routes';

function Screen(): ReactNode {
  const route = useRoute();
  const { state } = useAuth();
  const adminRoutes = [
    ROUTES.categories,
    ROUTES.optionGroups,
    ROUTES.modifierGroups,
    ROUTES.priceBooks,
  ];
  if (state.status !== 'authenticated') {
    return <Welcome />;
  }
  const branchIds = [
    ...new Set(state.session.user.grants.flatMap((g) => (g.branchId ? [g.branchId] : []))),
  ];
  const access = {
    branchIds,
    userId: state.session.user.id,
    token: state.session.accessToken,
    route,
  };
  if (route === ROUTES.kds || route === ROUTES.kdsStations) {
    return <Kds access={access} admin={route === ROUTES.kdsStations} />;
  }
  if (route === ROUTES.pos || route === ROUTES.serve || route.startsWith(ROUTES.order(''))) {
    return <Pos route={route} token={access.token} userId={access.userId} />;
  }
  if (route.startsWith(ROUTES.products) || adminRoutes.includes(route)) {
    return (
      <Catalog key={route} {...access} manage={state.session.user.canManageCatalog === true} />
    );
  }
  return <Welcome />;
}
export function App(): ReactNode {
  return (
    <div className={styles.shell}>
      <header className={styles.titlebar}>
        <span className={styles.logo} aria-hidden="true">
          S
        </span>
        <span className={styles.name}>{t('app.name')}</span>
        <span className={styles.spacer} />
        <a href={ROUTES.home}>{t('home')}</a>
        <a href={ROUTES.pos}>{t('pos')}</a>
        <a href={ROUTES.kds}>{t('kds')}</a>
        <a href={ROUTES.products}>{t('products')}</a>
        <UserMenu />
        <ThemeToggle />
      </header>
      <main className={styles.main}>
        <Screen />
      </main>
      <footer className={styles.statusbar}>
        <span>{t('health.label')}</span>
        <HealthBadge />
      </footer>
    </div>
  );
}
