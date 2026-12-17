import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { LoginForm } from './LoginForm';
import styles from './LoginPage.module.css';

export function LoginPage(): ReactNode {
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="login-title">
        <h1 id="login-title" className={styles.title}>
          {t('auth.title')}
        </h1>
        <p className={styles.subtitle}>{t('auth.subtitle')}</p>
        <LoginForm />
      </section>
    </main>
  );
}
