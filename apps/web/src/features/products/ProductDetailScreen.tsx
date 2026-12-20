import { EmptyState } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { SettingsLink } from '@/components/SettingsLink';
import { t } from '@/i18n';

import { ProductEditor } from './ProductEditor';
import { ProductNotice } from './ProductNotice';
import type { ProductAccess, ProductFrame } from './product-access';
import { isNotFound } from './product-errors';
import { productLinks } from './product-links';
import { useProduct, useProductLookups } from './product-queries';

type Props = { id?: string; access: ProductAccess; frame: ProductFrame };

export function ProductDetailScreen({ id, access, frame }: Props): ReactNode {
  const product = useProduct(access, id);
  const lookups = useProductLookups(access);
  const queries = [lookups.types, lookups.categories, lookups.branches, ...(id ? [product] : [])];
  const failed = queries.filter((query) => query.isError);
  if (failed.some((query) => query.data === undefined)) {
    return frame(
      null,
      <ProductNotice
        error={t(isNotFound(product.error) ? 'products.notFound' : 'products.detailFailed')}
        retry={() => {
          failed.forEach((query) => {
            void query.refetch();
          });
        }}
      />,
    );
  }
  if (queries.some((query) => query.isPending)) {
    return frame(null, <ProductNotice />);
  }
  const types = lookups.types.data ?? [];
  if (!id && !types.some(({ isActive }) => isActive)) {
    return frame(
      null,
      <EmptyState
        title={t('products.noTypes')}
        action={<SettingsLink link={productLinks.types} />}
      />,
    );
  }
  return (
    <ProductEditor
      access={access}
      frame={frame}
      product={product.data}
      data={{
        types,
        categories: lookups.categories.data ?? [],
        branches: lookups.branches.data ?? [],
      }}
    />
  );
}
