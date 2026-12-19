import { Button, Modal } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

import { t, type MessageKey } from '@/i18n';

import { CategoryDialogFields } from './CategoryDialogFields';
import styles from './categories.module.css';
import {
  useCategoryDialog,
  type CategoryDialogProps,
  type CategoryDialogState,
} from './use-category-dialog';

function title({ manage, row }: CategoryDialogProps): MessageKey {
  if (!manage) {
    return 'categories.view';
  }
  return row ? 'categories.edit' : 'categories.add';
}

function footer(
  props: CategoryDialogProps,
  dialog: CategoryDialogState,
  formId: string,
): ReactNode {
  const { row, manage } = props;
  return (
    <div className={styles.footer}>
      {manage && row ? (
        <Button
          size="sm"
          variant="ghost"
          className={row.isActive ? styles.stop : undefined}
          disabled={dialog.busy}
          onClick={dialog.toggle}
        >
          {t(row.isActive ? 'categories.off' : 'categories.resume')}
        </Button>
      ) : null}
      <span className={styles.spacer} />
      <Button size="sm" variant="secondary" onClick={dialog.close} disabled={dialog.busy}>
        {t(manage ? 'categories.cancel' : 'close')}
      </Button>
      {manage ? (
        <Button type="submit" size="sm" form={formId} loading={dialog.busy}>
          {t('categories.save')}
        </Button>
      ) : null}
    </div>
  );
}

export function CategoryDialog(props: CategoryDialogProps): ReactNode {
  const dialog = useCategoryDialog(props);
  const formId = useId();
  return (
    <Modal
      open
      title={t(title(props))}
      closeLabel={t('close')}
      onClose={dialog.close}
      footer={footer(props, dialog, formId)}
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          if (props.manage) {
            void dialog.form.handleSubmit(dialog.submit)(event);
          } else {
            event.preventDefault();
          }
        }}
      >
        <CategoryDialogFields
          tree={props.tree}
          dialog={dialog}
          self={(props.row ?? dialog.created)?.id}
          disabled={!props.manage || dialog.busy}
        />
      </form>
    </Modal>
  );
}
