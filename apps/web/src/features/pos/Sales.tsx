import { ERROR_CODES, isOrderOpen, orderSchema, type Order } from '@shopflow/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';
import { ApiRequestError, getJson } from '@/lib/api-client';
import { useBranchEvents } from '@/lib/realtime';

import { SalesPanels } from './SalesPanels';
import { tables, change, orderPath, type Access, type Change } from './data';
type Props = { id: string; access: Access };
export type Controls = {
  order: Order;
  busy: boolean;
  submit: (action: Change, done?: () => void) => void;
  error: string;
};
function message(error: unknown, action: Change) {
  return t(
    'tableId' in action && error instanceof ApiRequestError && error.code === ERROR_CODES.CONFLICT
      ? 'tableBusy'
      : 'saveFailed',
  );
}
function useSales({ id, access: { token, userId } }: Props) {
  const client = useQueryClient();
  const [notice, setNotice] = useState(false);
  const queryKey = [orderPath(id), userId];
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => getJson(orderPath(id), orderSchema, { token, signal }),
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  const mutation = useMutation({
    mutationFn: ({ order, action }: { order: Order; action: Change }) =>
      change(order, token, action),
    onMutate: async () => {
      setNotice(false);
      await client.cancelQueries({ queryKey });
    },
    onSuccess: (result) => {
      const next = 'split' in result ? result.order : result;
      if ('split' in result) {
        client.setQueryData([orderPath(result.split.id), userId], result.split);
        window.location.hash = ROUTES.order(result.split.id);
      }
      client.setQueryData(queryKey, next);
      if (!isOrderOpen(next.status)) {
        window.location.hash = ROUTES.pos;
      }
    },
    onError: async (error, { order }) => {
      if (error instanceof ApiRequestError && error.code === ERROR_CODES.CONFLICT) {
        await client.invalidateQueries({ queryKey: [tables(order.branchId), userId] });
      }
      if (error instanceof ApiRequestError && error.code === ERROR_CODES.ORDER_VERSION_CONFLICT) {
        setNotice(true);
        await query.refetch();
      }
    },
  });
  return {
    query,
    notice,
    mutation,
    busy: mutation.isPending || query.isFetching,
    error: mutation.isError && !notice ? message(mutation.error, mutation.variables.action) : '',
  };
}
export function Sales(props: Props): ReactNode {
  const { query, notice, mutation, busy, error } = useSales(props);
  useBranchEvents(query.data?.branchId, props.access.token, (event) => {
    if (event.orderId === props.id) {
      void query.refetch();
    }
  });
  if (query.isPending) {
    return t('loading');
  }
  const order = query.data;
  if (query.isError || order?.id !== props.id) {
    return <p role="alert">{t('auth.error.generic')}</p>;
  }
  const controls: Controls = {
    order,
    busy: busy || !isOrderOpen(order.status),
    error,
    submit: (action, done) => {
      mutation.mutate({ order, action }, { onSuccess: () => done?.() });
    },
  };
  return (
    <>
      {notice && <strong role="status">{t('changed')}</strong>}
      {controls.error && <p role="alert">{controls.error}</p>}
      <SalesPanels access={props.access} controls={controls} notice={notice} />
    </>
  );
}
