import type { Branch } from '@shopflow/contracts';
import { Alert, Button, Modal } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';
import { cx } from '@/lib/cx';

import { ProductScopeDialog } from './ProductScopeDialog';
import type { ProductAccess } from './product-access';
import buttonStyles from './product-buttons.module.css';
import styles from './product-dialog.module.css';
import { scopeError } from './product-errors';
import type { useProductListScreen } from './use-product-list-screen';

type Props = {
  state: ReturnType<typeof useProductListScreen>;
  access: ProductAccess;
  branches: Branch[];
};

function stopActions(id: string, { change, close }: Props['state']): ReactNode {
  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        className={buttonStyles.button}
        disabled={change.isPending}
        onClick={close}
      >
        {t('products.cancel')}
      </Button>
      <Button
        size="sm"
        variant="danger"
        className={cx(styles.danger, buttonStyles.button)}
        loading={change.isPending}
        onClick={() => {
          change.mutate({ id: id, update: { status: 'discontinued' } });
        }}
      >
        {t('products.stop')}
      </Button>
    </>
  );
}

export function ProductListDialogs({ state, access, branches }: Props): ReactNode {
  const { action, change, close } = state;
  if (!action) {
    return null;
  }
  if (action.mode === 'scope') {
    return (
      <ProductScopeDialog
        key={action.product.id}
        product={action.product}
        branches={branches}
        allowedBranches={access.scopeBranches}
        pending={change.isPending}
        error={change.isError ? scopeError(change.error) : undefined}
        onClose={close}
        onSave={(scope) => {
          change.mutate({ id: action.product.id, update: { scope } });
        }}
      />
    );
  }
  return (
    <Modal
      open
      role="alertdialog"
      className={styles.dialog}
      title={t('products.stopTitle')}
      closeLabel={t('close')}
      onClose={close}
      description={tf('products.stopConfirm', { name: action.product.name })}
      footer={stopActions(action.product.id, state)}
    >
      {change.isError ? <Alert tone="danger">{t('saveFailed')}</Alert> : null}
    </Modal>
  );
}
