import { Alert, Button, Modal } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { PrinterFields } from './PrinterFields';
import styles from './stations.module.css';
import {
  usePrinterDialog,
  type PrinterDialogProps,
  type PrinterDialogState,
} from './use-printer-dialog';

function title({ printer, manage }: PrinterDialogProps): string {
  if (!printer) {
    return t('printers.dialog.create');
  }
  return tf(manage ? 'printers.dialog.edit' : 'printers.dialog.view', { name: printer.name });
}

function footer(manage: boolean, formId: string, dialog: PrinterDialogState): ReactNode {
  return (
    <div className={styles.footer}>
      <Button size="sm" variant="secondary" disabled={dialog.busy} onClick={dialog.close}>
        {t(manage ? 'stations.cancel' : 'close')}
      </Button>
      <Button size="sm" variant="secondary" disabled title={t('printers.testUnavailable')}>
        {t('printers.test')}
      </Button>
      {manage ? (
        <Button type="submit" variant="primary" size="sm" form={formId} loading={dialog.busy}>
          {t('stations.save')}
        </Button>
      ) : null}
    </div>
  );
}

export function PrinterDialog(props: PrinterDialogProps): ReactNode {
  const dialog = usePrinterDialog(props);
  const formId = useId();
  return (
    <Modal
      open
      title={title(props)}
      closeLabel={t('close')}
      onClose={dialog.close}
      footer={footer(props.manage, formId, dialog)}
    >
      <form
        id={formId}
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          void dialog.form.handleSubmit(dialog.submit)(event);
        }}
      >
        <PrinterFields form={dialog.form} disabled={!props.manage || dialog.busy} />
        <p className={styles.hint}>{t('printers.testUnavailable')}</p>
        {dialog.message ? <Alert tone="danger">{t(dialog.message)}</Alert> : null}
      </form>
    </Modal>
  );
}
