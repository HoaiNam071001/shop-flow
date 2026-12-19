import { TextField, type TextFieldProps } from '@shopflow/ui';
import type { ReactNode } from 'react';

import styles from './modifier-groups.module.css';

export function ModifierField({ error, ...props }: TextFieldProps): ReactNode {
  return (
    <div className={styles.field}>
      <TextField {...props} error={error} />
      {error ? (
        <span className={styles.srOnly} role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
