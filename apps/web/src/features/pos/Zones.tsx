import type { PosTable } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { zones, openOrder } from './floor-utils';
export function Zones({
  list,
  busy,
  start,
}: {
  list: PosTable[];
  busy: boolean;
  start: (id: string) => void;
}): ReactNode {
  return (
    <>
      {zones(list).map(([zone, list]) => (
        <section key={zone}>
          <h3>{zone}</h3>
          <div className="pos-grid">
            {list.map((x) => (
              <button
                key={x.id}
                disabled={busy}
                data-active={Boolean(x.openOrderId)}
                onClick={() => {
                  if (x.openOrderId) {
                    openOrder(x.openOrderId);
                  } else {
                    start(x.id);
                  }
                }}
              >
                <strong>{x.code}</strong>
                <span>{t(x.openOrderId ? 'busy' : 'free')}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
