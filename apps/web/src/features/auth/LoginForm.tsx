import { zodResolver } from '@hookform/resolvers/zod';
import { loginRequestSchema, type LoginRequest } from '@shopflow/contracts';
import { Alert, Button, TextField } from '@shopflow/ui';
import { type ReactNode } from 'react';
import { useForm } from 'react-hook-form';

import { t } from '@/i18n';

import styles from './LoginPage.module.css';
import { PasswordField } from './PasswordField';
import { loginErrorKey, loginErrorTone } from './login-error';
import { useLogin } from './use-login';

export function LoginForm(): ReactNode {
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginRequest>({ resolver: zodResolver(loginRequestSchema), mode: 'onBlur' });

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        void handleSubmit((values) => {
          login.mutate(values);
        })(event);
      }}
    >
      {login.isError ? (
        <Alert tone={loginErrorTone(login.error)}>{t(loginErrorKey(login.error))}</Alert>
      ) : null}
      <TextField
        label={t('auth.email')}
        type="email"
        autoComplete="username"
        size="lg"
        error={errors.email ? t('auth.error.emailInvalid') : undefined}
        {...register('email')}
      />
      <PasswordField
        label={t('auth.password')}
        autoComplete="current-password"
        size="lg"
        error={errors.password ? t('auth.error.passwordInvalid') : undefined}
        {...register('password')}
      />
      <Button type="submit" variant="primary" size="lg" block loading={login.isPending}>
        {t('auth.submit')}
      </Button>
    </form>
  );
}
