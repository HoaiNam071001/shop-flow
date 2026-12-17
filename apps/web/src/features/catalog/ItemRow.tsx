import type { PriceBookItem } from '@shopflow/contracts';
import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
type Props = { row: PriceBookItem; pending: boolean; remove: (id: string) => void };
export function ItemRow({ row, pending, remove }: Props): ReactNode {
  return (
    <p>
      {row.variantId} · {formatMoney(row.price)}{' '}
      <button
        disabled={pending}
        onClick={() => {
          remove(row.variantId);
        }}
      >
        {t('removePrice')}
      </button>
    </p>
  );
}
