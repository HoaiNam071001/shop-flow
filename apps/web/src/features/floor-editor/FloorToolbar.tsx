import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, type MessageKey } from '@/i18n';

import styles from './floor-editor.module.css';

type Props = { save?: () => void; status?: MessageKey; disabled: boolean };

export function FloorToolbar({ save, status, disabled }: Props): ReactNode {
  return (
    <div className={styles.strip}>
      {status && (
        <span className={styles.status} role="status">
          {t(status)}
        </span>
      )}
      <Button size="sm" variant="secondary" disabled>
        {t('floor.print')}
      </Button>
      {save && (
        <Button size="sm" disabled={disabled} onClick={save}>
          {t('floor.save')}
        </Button>
      )}
    </div>
  );
}
