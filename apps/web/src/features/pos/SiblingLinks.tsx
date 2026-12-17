import type { Order } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { useOrders } from './bills-data';
import type { Access } from './data';

type Props = { access: Access; order: Order };
export function SiblingLinks({
  access,
  order,
  ids,
  tableId,
}: Props & { ids: string[]; tableId: string }): ReactNode {
  const query = useOrders(access, order.branchId, tableId);
  if (query.isError) {
    return <small role="alert">{t('auth.error.generic')}</small>;
  }
  if (query.isPending) {
    return t('loading');
  }
  const codes = new Map(query.data.map((x) => [x.id, x.code]));
  return (
    <nav className="pos-row">
      {ids.map(
        (id, index) =>
          id !== order.id && (
            <a key={id} href={ROUTES.order(id)}>
              <small>
                {t('billLink')
                  .replace('{number}', String(index + 1))
                  .replace('{code}', codes.get(id) ?? '')}
              </small>
            </a>
          ),
      )}
    </nav>
  );
}
