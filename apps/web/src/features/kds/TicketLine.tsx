import type { KitchenItem } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
type Props = { item: KitchenItem; undo: boolean; busy: boolean; onMove: () => void };
export function TicketLine({ item, undo, busy, onMove }: Props): ReactNode {
  return (
    <button className="kds-item" disabled={busy} onClick={onMove}>
      {' '}
      <strong>
        {item.quantity} × {item.name}
      </strong>
      {item.modifiers.map((m) => m.name).join(', ')}
      {item.note && <strong>{item.note}</strong>}
      {undo && t('undoKitchen')}
    </button>
  );
}
