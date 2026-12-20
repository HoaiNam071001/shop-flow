import type { ModifierGroup, OptionGroup } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { useModifierGroups } from '@/lib/modifier-groups-query';

import { ProductNotice } from './ProductNotice';
import type { ProductAccess } from './product-access';
import { useOptionGroups } from './product-queries';

export type GroupData = { options: OptionGroup[]; modifiers: ModifierGroup[]; notice?: ReactNode };

export function useProductGroups(
  access: ProductAccess,
  hasOptions: boolean,
  hasLinks: boolean,
): GroupData {
  const options = useOptionGroups(access, hasOptions || hasLinks);
  const modifiers = useModifierGroups(access, hasOptions);
  const queries = [
    ...(hasOptions || hasLinks ? [options] : []),
    ...(hasOptions ? [modifiers] : []),
  ];
  const failed = queries.filter((query) => query.isError);
  let notice: ReactNode;
  if (failed.length) {
    notice = (
      <ProductNotice
        error={t('products.detailFailed')}
        retry={() => {
          failed.forEach((query) => {
            void query.refetch();
          });
        }}
      />
    );
  } else if (queries.some((query) => query.isPending)) {
    notice = <ProductNotice />;
  }
  return { options: options.data ?? [], modifiers: modifiers.data ?? [], notice };
}
