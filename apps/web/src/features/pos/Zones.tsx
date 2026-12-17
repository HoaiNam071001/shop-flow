import type { PosTable } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { TableTile } from './TableTile';
import { zones } from './floor-utils';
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
              <TableTile key={x.id} table={x} busy={busy} start={start} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
