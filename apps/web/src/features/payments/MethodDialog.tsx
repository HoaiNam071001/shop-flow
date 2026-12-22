import { Alert, Button, Modal } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { BankFields, MethodSwitches } from './MethodFields';
import { methodName } from './payment-text';
import styles from './payments.module.css';
import { useMethodDialog, type MethodDialogProps } from './use-method-dialog';

export function MethodDialog(props: MethodDialogProps): ReactNode {
  const dialog = useMethodDialog(props);
  const formId = useId();
  const disabled = !props.state.manage || dialog.busy;
  const { kind } = props.method;
  return (
    <Modal
      open
      title={tf('payments.method.dialog', { name: methodName(kind) })}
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
        {dialog.bank ? (
          <BankFields
            form={dialog.form}
            setup={props.setup}
            disabled={disabled}
            noAccount={dialog.noAccount}
          />
        ) : null}
        <MethodSwitches form={dialog.form} disabled={disabled} />
        {kind === 'card' ? <p className={styles.hint}>{t('payments.method.cardNote')}</p> : null}
        {dialog.message ? <Alert tone="danger">{t(dialog.message)}</Alert> : null}
      </form>
    </Modal>
  );
}
