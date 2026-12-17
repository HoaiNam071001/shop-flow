import type { KitchenTicket } from '@shopflow/contracts';
import type { ReactNode, ComponentProps } from 'react';

import { t } from '@/i18n';

import { Ticket } from './Ticket';
type Props = Omit<ComponentProps<typeof Ticket>, 'ticket'> & { list: KitchenTicket[] };
export function Column({ list, stage, move, now }: Props): ReactNode {
  const tickets = list.filter((ticket) => ticket.items.some((i) => i.status === stage));
  const title = t(stage === 'ready' ? 'doneKitchen' : stage);
  return (
    <section key={stage} aria-label={title}>
      <h2>
        {title} ({tickets.length})
      </h2>
      {!tickets.length && t('noWaiting')}
      {tickets.map((ticket) => (
        <Ticket
          key={ticket.orderId + '-' + String(ticket.batch)}
          ticket={ticket}
          stage={stage}
          now={now}
          move={move}
        />
      ))}
    </section>
  );
}
