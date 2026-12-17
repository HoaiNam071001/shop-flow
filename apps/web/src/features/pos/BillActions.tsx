import { Button, Modal } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';

import { MergeDialog } from './MergeDialog';
import type { Controls } from './Sales';
import { SplitDialog } from './SplitDialog';
import { TransferDialog } from './TransferDialog';
import type { Access } from './data';

type Props = { controls: Controls; access: Access };
export type DialogProps = Props & { close: () => void };
export function BillActions({ controls, access }: Props): ReactNode {
  const [action, set] = useState<'transfer' | 'merge' | 'split'>();
  const { order, busy, error } = controls;
  const total = order.items.reduce((sum, line) => sum + line.quantity, 0);
  const close = () => {
    set(undefined);
  };
  const props = { controls, access, close };
  return (
    <div className="pos-between">
      {order.channel === 'dine_in' && (
        <Button
          disabled={busy}
          onClick={() => {
            set('transfer');
          }}
        >
          {t('transfer')}
        </Button>
      )}
      <Button
        disabled={busy}
        onClick={() => {
          set('merge');
        }}
      >
        {t('merge')}
      </Button>
      <Button
        disabled={busy || total < 2}
        onClick={() => {
          set('split');
        }}
      >
        {t('split')}
      </Button>
      {action && (
        <Modal open title={t(action)} closeLabel={t('close')} onClose={close}>
          <div className="pos">
            {error && <p role="alert">{error}</p>}
            {action === 'transfer' && <TransferDialog {...props} />}
            {action === 'merge' && <MergeDialog {...props} />}
            {action === 'split' && <SplitDialog {...props} total={total} />}
          </div>
        </Modal>
      )}
    </div>
  );
}
