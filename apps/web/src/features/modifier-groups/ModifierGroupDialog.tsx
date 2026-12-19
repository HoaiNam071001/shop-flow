import { Alert, Button, Modal } from '@shopflow/ui';
import { useEffect, useId, type ReactNode } from 'react';

import { t, type MessageKey } from '@/i18n';

import { ModifierGroupFields } from './ModifierGroupFields';
import { ModifierValues } from './ModifierValues';
import styles from './modifier-groups.module.css';
import { useModifierGroupDialog, type ModifierGroupDialogProps } from './use-modifier-group-dialog';

function title({ manage, group }: ModifierGroupDialogProps): MessageKey {
  if (!manage) {
    return 'modifierGroups.view';
  }
  return group ? 'modifierGroups.edit' : 'modifierGroups.create';
}

type DialogState = ReturnType<typeof useModifierGroupDialog>;

function footer(manage: boolean, formId: string, dialog: DialogState): ReactNode {
  const retry = dialog.error || (dialog.failures?.size ?? 0) > 0;
  return (
    <div className={styles.footer}>
      <Button size="sm" variant="secondary" onClick={dialog.close} disabled={dialog.busy}>
        {t(manage ? 'modifierGroups.cancel' : 'close')}
      </Button>
      {manage ? (
        <Button type="submit" size="sm" form={formId} loading={dialog.busy}>
          {t(retry ? 'error.retry' : 'modifierGroups.save')}
        </Button>
      ) : null}
    </div>
  );
}

export function ModifierGroupDialog(props: ModifierGroupDialogProps): ReactNode {
  const dialog = useModifierGroupDialog(props);
  const formId = useId();
  const { manage } = props;
  const { setFocus } = dialog.form;
  useEffect(() => {
    if (manage) {
      setFocus('name');
    }
  }, [manage, setFocus]);
  return (
    <div className={styles.dialog}>
      <Modal
        open
        size="lg"
        title={t(title(props))}
        closeLabel={t('close')}
        onClose={dialog.close}
        footer={footer(manage, formId, dialog)}
      >
        <form
          id={formId}
          className={styles.form}
          noValidate
          onSubmit={(event) => {
            if (manage) {
              void dialog.form.handleSubmit(dialog.submit)(event);
            } else {
              event.preventDefault();
            }
          }}
        >
          <ModifierGroupFields form={dialog.form} disabled={!manage || dialog.busy} />
          <ModifierValues dialog={dialog} editable={manage} />
          {dialog.error ? <Alert tone="danger">{t('modifierGroups.saveFailed')}</Alert> : null}
          {dialog.failures?.size ? (
            <Alert tone="danger">{t('modifierGroups.partial')}</Alert>
          ) : null}
        </form>
      </Modal>
    </div>
  );
}
