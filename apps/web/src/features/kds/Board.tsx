import { kitchenQueueSchema } from '@shopflow/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, type ReactNode } from 'react';

import { t } from '@/i18n';
import { getJson } from '@/lib/api-client';
import { API_PREFIX } from '@/lib/api-constants';
import { useMove, conflict } from '@/lib/kitchen';
import type { Access } from '@/lib/pages';
import { FALLBACK_MS, useBranchEvents } from '@/lib/realtime';

import { Column } from './Column';
const QUEUE = API_PREFIX + '/kitchen/queue';
const CLOCK_MS = 30_000;
const stages = ['sent', 'preparing', 'ready'] as const;
type Props = { access: Access; branchId: string; stationId: string };
function useBoard({ access: { userId, token }, branchId, stationId }: Props) {
  const client = useQueryClient();
  const key = [QUEUE, userId, branchId];
  const refresh = () => client.invalidateQueries({ queryKey: key });
  const params = new URLSearchParams({ branchId });
  if (stationId) {
    params.set('stationId', stationId);
  }
  const queue = useQuery({
    queryKey: [...key, stationId],
    queryFn: ({ signal }) =>
      getJson(QUEUE + '?' + params.toString(), kitchenQueueSchema, { signal, token }),
    refetchInterval: FALLBACK_MS,
    staleTime: 0,
  });
  useBranchEvents(branchId, token, () => {
    void refresh();
  });
  const move = useMove(token, refresh);
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => {
      set(Date.now());
    }, CLOCK_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return { queue, move, now };
}
export function Board(props: Props): ReactNode {
  const { queue, move, now } = useBoard(props);
  if (queue.isPending) {
    return t('loading');
  }
  if (queue.isError) {
    return <p role="alert">{t('auth.error.generic')}</p>;
  }
  return (
    <>
      {move.isError &&
        (conflict(move.error) ? (
          <p role="status">{t('changed')}</p>
        ) : (
          <p role="alert">{t('saveFailed')}</p>
        ))}
      <div className="kds-board">
        {stages.map((stage) => (
          <Column key={stage} stage={stage} list={queue.data.tickets} move={move} now={now} />
        ))}
      </div>
    </>
  );
}
