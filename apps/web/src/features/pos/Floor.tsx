import { ERROR_CODES, isOrderOpen, orderSchema, tablePageSchema } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { ApiRequestError, postJson } from '@/lib/api-client';
import { pages } from '@/lib/pages';

import { Zones } from './Zones';
import { floor, orders, tables, type Access } from './data';
import { openOrder } from './floor-utils';
type Props = { branchId: string; access: Access };
function useCreate({ branchId, access: { token } }: Props) {
  return useMutation({
    mutationFn: async (tableId: string | null) => {
      try {
        const body = {
          branchId,
          tableId,
          channel: tableId ? 'dine_in' : 'takeaway',
          clientId: crypto.randomUUID(),
        };
        return (await postJson(orders, orderSchema, { token, body })).id;
      } catch (error) {
        if (
          !tableId ||
          !(error instanceof ApiRequestError) ||
          error.code !== ERROR_CODES.CONFLICT
        ) {
          throw error;
        }
        const list = await pages(tables(branchId), tablePageSchema, {
          token,
          signal: new AbortController().signal,
        });
        const id = list.find((x) => x.id === tableId)?.openOrderIds[0];
        if (!id) {
          throw error;
        }
        return id;
      }
    },
  });
}
export function Floor(props: Props): ReactNode {
  const { branchId, access } = props;
  const query = useQuery({
    queryKey: [tables(branchId), access.userId],
    queryFn: ({ signal }) => floor(branchId, { token: access.token, signal }),
    staleTime: 0,
  });
  const create = useCreate(props);
  const start = (id: string | null) => {
    create.mutate(id, { onSuccess: openOrder });
  };
  const away =
    query.data?.orders.filter((o) => o.channel === 'takeaway' && isOrderOpen(o.status)) ?? [];
  return (
    <>
      <Button
        disabled={create.isPending}
        onClick={() => {
          start(null);
        }}
      >
        {t('away')}
      </Button>
      {(create.isError || query.isError) && <p role="alert">{t('auth.error.generic')}</p>}
      {query.isPending && t('loading')}
      {query.data && (
        <>
          {!query.data.tables.length && <p>{t('noData')}</p>}
          <Zones list={query.data.tables} busy={create.isPending} start={start} />
          <h3>{t('openAway')}</h3>
          <div className="pos-grid">
            {away.length === 0 && t('noData')}
            {away.map((o) => (
              <button
                disabled={create.isPending}
                key={o.id}
                onClick={() => {
                  openOrder(o.id);
                }}
              >
                {o.code}
                <span>{t(o.status)}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
