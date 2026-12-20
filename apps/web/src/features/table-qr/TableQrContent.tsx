import { type TableQr } from '@shopflow/contracts';
import { EmptyState, Toast, ToastRegion } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { TableQrBody } from './TableQrBody';
import { TableQrToolbar } from './TableQrToolbar';
import { openPrintDialog } from './print-dialog';
import { EMPTY_QR_TEMPLATE } from './qr-template';
import { type QrCaller } from './table-qr-api';
import styles from './table-qr.module.css';
import { useQrNotice } from './use-qr-notice';
import { useQrSelection } from './use-qr-selection';
import { useQrTemplate } from './use-qr-template';
import { useReissue } from './use-reissue';
import { useTableQrWrites } from './use-table-qr-writes';

type Props = {
  caller: QrCaller;
  branchName: string;
  enabled: boolean;
  tables: TableQr[];
  frame: (actions: ReactNode, content: ReactNode) => ReactNode;
};

function EmptyBranch(): ReactNode {
  return (
    <EmptyState
      icon="grid"
      title={t('qr.emptyTitle')}
      action={
        <a href={ROUTES.floorEditor} className={styles.link}>
          {t('qr.drawFloor')}
        </a>
      }
    />
  );
}

/** The loaded A51 screen: toolbar, the body and the notices. */
export function TableQrContent({ caller, branchName, enabled, tables, frame }: Props): ReactNode {
  const writes = useTableQrWrites(caller);
  const selection = useQrSelection(tables);
  const [notice, notify] = useQrNotice();
  const reissue = useReissue(writes, notify);
  const [template, change] = useQrTemplate(caller.branchId, {
    ...EMPTY_QR_TEMPLATE,
    title: branchName,
    line: t('qr.defaultLine'),
  });
  const blocked = selection.over > 0 || selection.missing > 0 || selection.chosen.length === 0;
  const print = (pdf: boolean): void => {
    if (pdf) {
      notify(t('qr.pdfHint'));
    }
    openPrintDialog();
  };
  return frame(
    <TableQrToolbar disabled={blocked} onPrint={print} />,
    <div className={styles.page}>
      {tables.length === 0 ? (
        <EmptyBranch />
      ) : (
        <TableQrBody
          {...{ tables, enabled, blocked, selection, template, change, writes, reissue }}
          turnedOn={() => {
            notify(t('qr.turnedOn'));
          }}
        />
      )}
      <ToastRegion label={t('qr.notices')}>
        {notice ? (
          <Toast key={notice.id} tone="success" title={notice.text} closeLabel={t('close')} />
        ) : null}
      </ToastRegion>
    </div>,
  );
}
