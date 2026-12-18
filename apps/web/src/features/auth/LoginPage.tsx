import { type ReactNode } from 'react';

import { CenterCard } from '@/components/CenterCard';
import { t } from '@/i18n';

import { LoginForm } from './LoginForm';

/** C01: sign in with email and password. Phone and quick PIN sign-in come in a later step. */
export function LoginPage({ corner }: { corner?: ReactNode }): ReactNode {
  return (
    <CenterCard title={t('auth.title')} subtitle={t('auth.subtitle')} corner={corner}>
      <LoginForm />
    </CenterCard>
  );
}
