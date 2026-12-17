import { isOrderOpen } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';

import { Batches } from './Batches';
import { BillActions } from './BillActions';
import { BillLinks } from './BillLinks';
import type { Controls } from './Sales';
import { TextDialog } from './TextDialog';
import { Totals } from './Totals';
import type { Access } from './data';
export function Cart({ access, ...props }: Controls & { access: Access }): ReactNode {
  const { order, busy, submit } = props;
  const [cancel, setCancel] = useState(false);
  const pending = order.items.some((x) => x.status === 'pending');
  return (
    <aside className="pos-cart">
      {order.channel === 'dine_in' && <BillLinks order={order} access={access} />}
      <strong>
        {order.code} · {t(order.status)}
      </strong>
      <Batches items={order.items} controls={props} />
      <Totals order={order} />
      {isOrderOpen(order.status) && <BillActions controls={props} access={access} />}
      <div className="pos-between">
        {order.status === 'draft' && (
          <Button
            variant="danger"
            disabled={busy}
            onClick={() => {
              setCancel(true);
            }}
          >
            {t('cancelOrder')}
          </Button>
        )}
        <Button
          variant="primary"
          disabled={busy || !pending}
          onClick={() => {
            submit({ send: true });
          }}
        >
          {t('send')}
        </Button>
      </div>
      {cancel && (
        <TextDialog
          controls={props}
          close={() => {
            setCancel(false);
          }}
        />
      )}
    </aside>
  );
}
