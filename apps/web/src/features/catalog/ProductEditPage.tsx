import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { useCategories } from '@/lib/categories-query';

import { ModifierPicker } from './ModifierPicker';
import { ProductForm } from './ProductForm';
import { VariantForm } from './VariantForm';
import { products, editorData, type Access } from './data';
export function ProductEditPage(access: Access & { id: string | undefined }): ReactNode {
  const { id, userId, token } = access;
  const categories = useCategories(access);
  const editor = useQuery({
    queryKey: [products, userId, 'editor', id],
    queryFn: ({ signal }) => editorData(id, { token, signal }),
  });
  if (editor.isError || categories.isError) {
    return <p role="alert">{t('failed')}</p>;
  }
  if (editor.isPending || categories.isPending) {
    return <p>{t('loading')}</p>;
  }
  const { definitions, product, optionsList } = editor.data;
  if (!definitions.length) {
    return <p>{t('noTypes')}</p>;
  }
  const groups = optionsList.filter((group) => product?.optionGroupIds.includes(group.id));
  return (
    <>
      <h1>{t(product ? 'edit' : 'create')}</h1>
      <ProductForm {...editor.data} categories={categories.data} token={token} />
      {product ? (
        <>
          <ModifierPicker key={product.id} {...access} product={product} />
          {product.variants.map((variant) => (
            <VariantForm
              key={variant.id}
              id={product.id}
              token={token}
              groups={groups}
              variant={variant}
            />
          ))}
          {groups.length > 0 ? <VariantForm groups={groups} token={token} id={product.id} /> : null}
        </>
      ) : null}
    </>
  );
}
