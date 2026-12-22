import { Alert, Button, Modal } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

import { t } from '@/i18n';

import { AccountFields } from './AccountFields';
import { AccountQrPreview } from './AccountQrPreview';
import styles from './payments.module.css';
import { useAccountDialog, type AccountDialogProps } from './use-account-dialog';

function title({ state, account }: AccountDialogProps): string {
  if (!account) {
    return t('payments.account.create');
  }
  return t(state.manage ? 'payments.account.edit' : 'payments.account.view');
}

export function AccountDialog(props: AccountDialogProps): ReactNode {
  const dialog = useAccountDialog(props);
  const formId = useId();
  const disabled = !props.state.manage || dialog.busy;
  return (
    <Modal
      open
      title={title(props)}
      closeLabel={t('close')}
      onClose={dialog.close}
      footer={
        <div className={styles.footer}>
          <Button size="lg" variant="secondary" disabled={dialog.busy} onClick={dialog.close}>
            {t('payments.cancel')}
          </Button>
          <Button type="submit" variant="primary" size="lg" form={formId} loading={dialog.busy}>
            {t('payments.save')}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          void dialog.form.handleSubmit(dialog.submit)(event);
        }}
      >
        <AccountFields form={dialog.form} disabled={disabled} />
        <AccountQrPreview control={dialog.form.control} />
        {dialog.message ? <Alert tone="danger">{t(dialog.message)}</Alert> : null}
      </form>
    </Modal>
  );
}
