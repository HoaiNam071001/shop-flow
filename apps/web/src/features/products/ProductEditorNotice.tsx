import { Alert } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { VariantWriteError } from './product-write';
import type { ProductEditorState } from './use-product-editor';

export function ProductEditorNotice({ editor }: { editor: ProductEditorState }): ReactNode {
  if (editor.validationError) {
    return <Alert tone="danger">{t('products.saveInvalid')}</Alert>;
  }
  if (editor.mutation.isError) {
    const fallback =
      editor.mutation.error instanceof VariantWriteError
        ? 'products.duplicateVariant'
        : 'saveFailed';
    return <Alert tone="danger">{t(editor.partial ? 'products.partialSave' : fallback)}</Alert>;
  }
  if (editor.mutation.isSuccess && !editor.dirty) {
    return <Alert tone="success">{t('products.saved')}</Alert>;
  }
  return null;
}
