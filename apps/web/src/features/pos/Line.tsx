import { type OrderItem } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { formatMoney } from '@shopflow/utils';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';

import type { Controls } from './Sales';
import { Stepper } from './Stepper';
import { TextDialog } from './TextDialog';
type Props = {
  service?: { busy: boolean; serve: (items: OrderItem[]) => void } | undefined;
  item: OrderItem;
  controls: Controls | undefined;
};
export function Line({ item, controls, service }: Props): ReactNode {
  const [edit, setEdit] = useState(false);

  return (
    <article>
      <div className="pos-between">
        <strong>
          {item.quantity} × {item.name}
        </strong>
        {controls && formatMoney(item.lineTotal)}
      </div>
      {item.modifiers.map((m) => (
        <div key={m.modifierId}>{m.name}</div>
      ))}
      {item.note && <p>{item.note}</p>}
      {t(item.status)}
      {serveAction(item, service)}
      {controls && item.status === 'pending' && (
        <div className="pos-row">
          <Stepper item={item} controls={controls} />
          <Button
            disabled={controls.busy}
            onClick={() => {
              setEdit(true);
            }}
          >
            {t('note')}
          </Button>
          <Button
            disabled={controls.busy}
            onClick={() => {
              controls.submit({ remove: item.id });
            }}
          >
            {t('remove')}
          </Button>
        </div>
      )}
      {controls && edit && (
        <TextDialog
          controls={controls}
          item={item}
          close={() => {
            setEdit(false);
          }}
        />
      )}
    </article>
  );
}
function serveAction(item: OrderItem, service: Props['service']) {
  if (!service || item.status !== 'ready') {
    return null;
  }
  return (
    <Button
      disabled={service.busy}
      onClick={() => {
        service.serve([item]);
      }}
    >
      {t('served')}
    </Button>
  );
}
