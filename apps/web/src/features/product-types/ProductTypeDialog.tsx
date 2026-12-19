import { Button, Modal } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { FormProvider } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { ProductTypeEditor } from './ProductTypeEditor';
import { ProductTypeStatusDialog } from './ProductTypeStatusDialog';
import styles from './product-types.module.css';
import {
  useProductTypeDialog,
  type DialogProps,
  type DialogState,
} from './use-product-type-dialog';

function footer(dialog: DialogState, formId: string): ReactNode {
  const { current, pending } = dialog;
  const partial = dialog.failures.length > 0;
  return (
    <div className={styles.footer}>
      {current && !partial ? (
        <Button
          size="sm"
          variant="ghost"
          className={current.isActive ? styles.stop : undefined}
          disabled={pending}
          onClick={() => {
            dialog.setConfirming(true);
          }}
        >
          {t(current.isActive ? 'productTypes.off' : 'productTypes.resume')}
        </Button>
      ) : null}
      <span className={styles.spacer} />
      <Button size="sm" variant="secondary" onClick={dialog.close} disabled={pending}>
        {t(partial ? 'close' : 'productTypes.cancel')}
      </Button>
      {partial ? null : (
        <Button type="submit" size="sm" form={formId} loading={pending}>
          {t('productTypes.save')}
        </Button>
      )}
    </div>
  );
}

export function ProductTypeDialog(props: DialogProps): ReactNode {
  const dialog = useProductTypeDialog(props);
  const formId = useId();
  const title = dialog.current
    ? tf('productTypes.edit', { name: dialog.current.name })
    : t('productTypes.add');
  return (
    <>
      <div className={styles.detail} hidden={dialog.confirming}>
        <Modal
          open
          size="lg"
          title={title}
          closeLabel={t('close')}
          onClose={dialog.close}
          footer={footer(dialog, formId)}
        >
          <FormProvider {...dialog.form}>
            <ProductTypeEditor original={props.type} dialog={dialog} formId={formId} />
          </FormProvider>
        </Modal>
      </div>
      <ProductTypeStatusDialog dialog={dialog} />
    </>
  );
}
