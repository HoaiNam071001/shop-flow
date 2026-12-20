import { Button, buttonClassName } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t, type MessageKey } from '@/i18n';

import styles from './floor-editor.module.css';

type Props = { save?: () => void; status?: MessageKey; disabled: boolean; canPrint?: boolean };

export function FloorToolbar({ save, status, disabled, canPrint = false }: Props): ReactNode {
  return (
    <div className={styles.strip}>
      {status && (
        <span className={styles.status} role="status">
          {t(status)}
        </span>
      )}
      {canPrint ? (
        <a className={buttonClassName({ size: 'sm', variant: 'secondary' })} href={ROUTES.tableQr}>
          {t('floor.print')}
        </a>
      ) : null}
      {save && (
        <Button size="sm" disabled={disabled} onClick={save}>
          {t('floor.save')}
        </Button>
      )}
    </div>
  );
}
