import type { Order } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { SiblingLinks } from './SiblingLinks';
import { useTables } from './bills-data';
import type { Access } from './data';

type Props = { access: Access; order: Order };
export function BillLinks({ access, order }: Props): ReactNode {
  const tables = useTables(access, order.branchId);
  const ids = tables.data?.find((x) => x.id === order.tableId)?.openOrderIds;
  if (tables.isError) {
    return <small role="alert">{t('auth.error.generic')}</small>;
  }
  if (tables.isPending) {
    return t('loading');
  }
  if (!ids || ids.length < 2 || !ids.includes(order.id) || !order.tableId) {
    return null;
  }
  return <SiblingLinks access={access} order={order} ids={ids} tableId={order.tableId} />;
}
