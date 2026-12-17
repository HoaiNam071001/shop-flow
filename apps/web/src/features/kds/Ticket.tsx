import type { KitchenTicket } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import type { useMove } from '@/lib/kitchen';

import { TicketLine } from './TicketLine';
const MINUTE = 60_000,
  WARNING = 10,
  DANGER = 20;
const target = { sent: 'preparing', preparing: 'ready', ready: 'preparing' } as const;
type Props = {
  ticket: KitchenTicket;
  stage: keyof typeof target;
  now: number;
  move: ReturnType<typeof useMove>;
};
function severity(minutes: number) {
  if (minutes >= DANGER) {
    return 'danger';
  }
  return minutes >= WARNING ? 'warning' : 'normal';
}
export function Ticket({ ticket, stage, now, move }: Props): ReactNode {
  const minutes = Math.max(0, Math.floor((now - Date.parse(ticket.sentAt)) / MINUTE));
  const items = ticket.items.filter((i) => i.status === stage);
  const to = target[stage];
  return (
    <article data-wait={severity(minutes)}>
      <header>
        <strong>{ticket.tableCode ?? t('away')}</strong> · {ticket.orderCode} · {t('batch')}{' '}
        {ticket.batch}
        <div>{t('minutes').replace('{count}', String(minutes))}</div>
      </header>
      {ticket.orderNote && <strong>{ticket.orderNote}</strong>}
      {items.map((item) => (
        <TicketLine
          key={item.id}
          item={item}
          undo={stage === 'ready'}
          busy={move.isPending}
          onMove={() => {
            move.mutate({ items: [item], to });
          }}
        />
      ))}
      {stage !== 'ready' && (
        <Button
          disabled={move.isPending}
          onClick={() => {
            move.mutate({ items, to });
          }}
        >
          {t(stage === 'sent' ? 'startAll' : 'finishAll')}
        </Button>
      )}
    </article>
  );
}
