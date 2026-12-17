import { Button } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';

import { Batches } from './Batches';
import type { Controls } from './Sales';
import { TextDialog } from './TextDialog';
import { Totals } from './Totals';
export function Cart(props: Controls): ReactNode {
  const { order, busy, submit } = props;
  const [cancel, setCancel] = useState(false);
  const pending = order.items.some((x) => x.status === 'pending');
  return (
    <aside className="pos-cart">
      <strong>
        {order.code} · {t(order.status)}
      </strong>
      <Batches {...props} />
      <Totals order={order} />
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
