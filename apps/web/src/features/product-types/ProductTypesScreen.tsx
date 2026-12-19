import { Button, Icon, Toast, ToastRegion } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { ProductTypeDialog } from './ProductTypeDialog';
import { ProductTypeList } from './ProductTypeList';
import { useProductTypes, type Caller } from './product-types-api';
import styles from './product-types.module.css';
import { useProductTypesScreen } from './use-product-types-screen';

type Props = Caller & { frame: (actions: ReactNode, content: ReactNode) => ReactNode };

export function ProductTypesScreen({ frame, ...caller }: Props): ReactNode {
  const state = useProductTypesScreen();
  const list = useProductTypes(caller);
  const actions = (
    <Button
      size="sm"
      icon={<Icon name="plus" />}
      onClick={() => {
        state.setEditing({});
      }}
    >
      {t('productTypes.add')}
    </Button>
  );
  return frame(
    actions,
    <div className={styles.page}>
      <ProductTypeList list={list} state={state} />
      {state.editing ? (
        <ProductTypeDialog
          token={caller.token}
          type={state.editing.type}
          onSaved={state.notify}
          onClose={() => {
            state.setEditing(undefined);
          }}
        />
      ) : null}
      <ToastRegion label={t('productTypes.notices')}>
        {state.notice ? (
          <Toast
            key={state.notice.id}
            tone="success"
            title={state.notice.text}
            closeLabel={t('close')}
          />
        ) : null}
      </ToastRegion>
    </div>,
  );
}
