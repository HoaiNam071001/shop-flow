import {
  productSchema,
  updateProductModifierGroupsSchema,
  type Product,
} from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { putJson } from '@/lib/api-client';

import { Editor } from './Editor';
import { ModifierChoices } from './ModifierChoices';
import { productPath, products, useModifierGroups, type Access } from './data';

export function ModifierPicker(access: Access & { product: Product }): ReactNode {
  const query = useModifierGroups(access);
  if (query.isPending) {
    return <p>{t('loading')}</p>;
  }
  if (query.isError) {
    return <p role="alert">{t('failed')}</p>;
  }
  const { product, token } = access;
  const path = productPath(product.id) + '/modifier-groups';
  return (
    <section>
      <h2>{t('modifierGroups')}</h2>
      {query.data.length ? (
        <Editor
          resource={products}
          schema={updateProductModifierGroupsSchema}
          initial={{ modifierGroupIds: product.modifierGroupIds }}
          submit={async (body) => putJson(path, productSchema, { token, body })}
        >
          <ModifierChoices groups={query.data} />
        </Editor>
      ) : (
        <p>{t('noRecords')}</p>
      )}
    </section>
  );
}
