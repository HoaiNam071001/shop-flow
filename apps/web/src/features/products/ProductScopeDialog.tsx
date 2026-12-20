import { zodResolver } from '@hookform/resolvers/zod';
import { productScopeSchema, type Branch, type Product } from '@shopflow/contracts';
import { Alert, Modal } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { Controller, useForm, type Control } from 'react-hook-form';
import { z } from 'zod';

import { t } from '@/i18n';

import { ProductDialogActions } from './ProductDialogActions';
import { ScopeUI } from './ScopeUI';
import type { ProductAccess } from './product-access';
import styles from './product-dialog.module.css';
import scopeStyles from './scope.module.css';

type Props = {
  product: Product;
  branches: Branch[];
  allowedBranches: ProductAccess['scopeBranches'];
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSave: (scope: Product['scope']) => void;
};

const schema = z.object({ scope: productScopeSchema });

function scopeField(
  control: Control<z.infer<typeof schema>>,
  { branches, allowedBranches, pending }: Pick<Props, 'branches' | 'allowedBranches' | 'pending'>,
): ReactNode {
  return (
    <Controller
      control={control}
      name="scope"
      render={({ field }) => (
        <ScopeUI
          value={field.value}
          branches={branches}
          allowedBranches={allowedBranches}
          disabled={pending}
          onChange={field.onChange}
        />
      )}
    />
  );
}

export function ProductScopeDialog(props: Props): ReactNode {
  const { product, branches, allowedBranches, pending, error, onClose, onSave } = props;
  const id = useId();
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { scope: product.scope },
    mode: 'onChange',
  });
  return (
    <Modal
      open
      className={styles.scopeDialog}
      description={product.name}
      title={t('products.scope')}
      closeLabel={t('close')}
      onClose={() => {
        if (!pending) {
          onClose();
        }
      }}
      footer={
        <ProductDialogActions
          formId={id}
          onClose={onClose}
          submitLabel={t('save')}
          pending={pending}
          disabled={!form.formState.isValid}
        />
      }
    >
      <form
        id={id}
        className={scopeStyles.scope}
        onSubmit={(event) => {
          void form.handleSubmit(({ scope }) => {
            onSave(scope);
          })(event);
        }}
      >
        {error ? <Alert tone="danger">{error}</Alert> : null}
        {scopeField(form.control, { branches, allowedBranches, pending })}
      </form>
    </Modal>
  );
}
