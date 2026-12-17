import type { Product } from '@shopflow/contracts';
import { formatMoney } from '@shopflow/utils';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';

import { ItemDialog } from './ItemDialog';
import type { Controls } from './Sales';
import { price, type Access, type MenuData } from './data';
export type TileProps = { access: Access; controls: Controls; data: MenuData; product: Product };
export function Tile(props: TileProps): ReactNode {
  const { access, controls, product } = props;
  const [open, set] = useState<number>();
  const first = product.variants[0];
  const query = useQuery({
    ...price(access, controls.order.branchId, first?.id ?? ''),
    enabled: Boolean(first),
  });
  const fallback = query.isError ? t('catalog.emptyPrice') : t('loading');
  return (
    <>
      <button
        disabled={controls.busy || !query.data}
        onClick={() => {
          set(controls.order.version);
        }}
      >
        {product.imageUrl && <img src={product.imageUrl} alt="" loading="lazy" />}
        <strong>{product.name}</strong>
        <span>{query.data ? formatMoney(query.data.price) : fallback}</span>
      </button>
      {open === controls.order.version && (
        <ItemDialog
          {...props}
          close={() => {
            set(undefined);
          }}
        />
      )}
    </>
  );
}
