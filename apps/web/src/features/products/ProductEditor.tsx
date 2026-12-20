import type { Branch, Category, Product, ProductType } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t, tf } from '@/i18n';
import { cx } from '@/lib/cx';

import { ProductEditorNotice } from './ProductEditorNotice';
import { ProductEditorTabs } from './ProductEditorTabs';
import { ProductLeaveDialog } from './ProductLeaveDialog';
import type { ProductAccess, ProductFrame } from './product-access';
import buttonStyles from './product-buttons.module.css';
import styles from './product-editor.module.css';
import { useProductEditor, type ProductEditorState } from './use-product-editor';
import { useProductGroups } from './use-product-groups';

type Props = {
  access: ProductAccess;
  frame: ProductFrame;
  product?: Product;
  data: { types: ProductType[]; categories: Category[]; branches: Branch[] };
};

function editorActions(
  editor: ProductEditorState,
  id: string,
  manage: boolean,
  hasNotice: boolean,
): ReactNode {
  const { busy } = editor;
  return (
    <div className={cx(styles.toolbarActions, buttonStyles.actions)}>
      {editor.dirty ? (
        <span className={styles.dirty} role="status">
          {t('products.dirty')}
        </span>
      ) : null}
      <Button
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={() => {
          editor.leave.request(ROUTES.products);
        }}
      >
        {t(manage ? 'products.cancel' : 'close')}
      </Button>
      {manage ? (
        <Button
          size="sm"
          variant="primary"
          type="submit"
          form={id}
          loading={busy}
          disabled={busy || hasNotice}
        >
          {t('save')}
        </Button>
      ) : null}
    </div>
  );
}

export function ProductEditor({ access, frame, product, data }: Props): ReactNode {
  const editor = useProductEditor({ access, product, types: data.types });
  const id = useId();
  const groups = useProductGroups(
    access,
    editor.hasOptions,
    Boolean(editor.values.optionGroupIds?.length),
  );
  const { busy } = editor;
  const title = product?.name ?? t('products.add');
  return frame(
    editorActions(editor, id, access.manage, Boolean(groups.notice)),
    <div className={styles.editor}>
      <ProductEditorNotice editor={editor} />
      <form
        id={id}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void editor.save();
        }}
      >
        <div inert={busy}>
          <ProductEditorTabs editor={editor} access={access} data={data} groups={groups} />
        </div>
      </form>
      {editor.leave.destination !== undefined ? (
        <ProductLeaveDialog
          onStay={() => {
            editor.leave.setDestination(undefined);
          }}
          onLeave={() => {
            editor.leave.leave(editor.leave.destination ?? ROUTES.products);
          }}
        />
      ) : null}
    </div>,
    {
      title,
      contentLayout: 'flush',
      crumb: (
        <>
          {tf('products.catalogCrumb', { group: t('nav.catalog') })}
          <a href={ROUTES.products}>{t('products')}</a>
          <span>{tf('products.detailCrumb', { name: title })}</span>
        </>
      ),
    },
  );
}
