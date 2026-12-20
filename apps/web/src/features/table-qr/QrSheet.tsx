import type { TableQr } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { cx } from '@/lib/cx';

import { QrCard } from './QrCard';
import { QR_PAPERS, type QrTemplate } from './qr-template';
import { tableQrUrl } from './table-qr-url';
import styles from './table-qr.module.css';

type Props = { cards: readonly TableQr[]; template: QrTemplate; label: string };

/** One printed page: the cards of the chosen sheet size. Tables without a QR draw nothing. */
export function QrSheet({ cards, template, label }: Props): ReactNode {
  const { columns } = QR_PAPERS[template.paper];
  return (
    <div
      className={cx(styles.sheet, template.paper === 'tent' && styles.tent)}
      style={{ gridTemplateColumns: `repeat(${String(columns)}, minmax(0, 1fr))` }}
      aria-label={label}
    >
      {cards.map((table) =>
        table.token === null ? null : (
          <QrCard
            key={table.id}
            code={table.code}
            url={tableQrUrl(table.token, window.location)}
            template={template}
          />
        ),
      )}
    </div>
  );
}
