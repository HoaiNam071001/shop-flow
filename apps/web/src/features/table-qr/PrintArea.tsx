import type { TableQr } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { QrSheet } from './QrSheet';
import { QR_PAPERS, paginate, type QrTemplate } from './qr-template';
import styles from './table-qr.module.css';

type Props = { tables: readonly TableQr[]; template: QrTemplate };

/** Every chosen card, one block per page. Hidden on screen; the browser prints only this. */
export function PrintArea({ tables, template }: Props): ReactNode {
  const pages = paginate(tables, QR_PAPERS[template.paper].perPage);
  return (
    <div className={styles.printArea} aria-hidden="true">
      {pages.map((cards) => (
        <div key={cards[0]?.id} className={styles.printPage}>
          <QrSheet cards={cards} template={template} label="" />
        </div>
      ))}
    </div>
  );
}
