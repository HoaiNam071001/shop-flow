import { Button, Modal } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { cx } from '@/lib/cx';

import buttonStyles from './product-buttons.module.css';
import styles from './product-dialog.module.css';

type Props = { onStay: () => void; onLeave: () => void };

export function ProductLeaveDialog({ onStay, onLeave }: Props): ReactNode {
  return (
    <Modal
      open
      role="alertdialog"
      className={styles.dialog}
      title={t('products.leave')}
      description={t('products.leaveText')}
      closeLabel={t('close')}
      onClose={onStay}
      footer={
        <>
          <Button size="sm" variant="secondary" className={buttonStyles.button} onClick={onStay}>
            {t('products.stay')}
          </Button>
          <Button
            size="sm"
            variant="danger"
            className={cx(styles.danger, buttonStyles.button)}
            onClick={onLeave}
          >
            {t('products.discard')}
          </Button>
        </>
      }
    />
  );
}
