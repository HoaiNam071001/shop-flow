import { TextField, type TextFieldProps } from '@shopflow/ui';
import { type ReactNode, useState } from 'react';

import { t } from '@/i18n';

import styles from './LoginPage.module.css';

type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'suffix'>;

/** A password input with a Hiện / Ẩn button, as in the C01 mock. */
export function PasswordField(props: PasswordFieldProps): ReactNode {
  const [shown, setShown] = useState(false);
  return (
    <TextField
      {...props}
      type={shown ? 'text' : 'password'}
      suffix={
        <button
          type="button"
          className={styles.reveal}
          aria-pressed={shown}
          aria-label={t('auth.showPassword')}
          onClick={() => {
            setShown((current) => !current);
          }}
        >
          {t(shown ? 'auth.hide' : 'auth.show')}
        </button>
      }
    />
  );
}
