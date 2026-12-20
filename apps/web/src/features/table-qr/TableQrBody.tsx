import { type TableQr } from '@shopflow/contracts';
import { Alert } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { PrintArea } from './PrintArea';
import { QrOffBanner } from './QrOffBanner';
import { ReissueDialog } from './ReissueDialog';
import { TablePicker } from './TablePicker';
import { TemplatePanel } from './TemplatePanel';
import type { QrTemplate } from './qr-template';
import styles from './table-qr.module.css';
import type { QrSelection } from './use-qr-selection';
import type { useReissue } from './use-reissue';
import type { useTableQrWrites } from './use-table-qr-writes';

type Props = {
  tables: readonly TableQr[];
  enabled: boolean;
  blocked: boolean;
  selection: QrSelection;
  template: QrTemplate;
  change: (change: Partial<QrTemplate>) => void;
  writes: ReturnType<typeof useTableQrWrites>;
  reissue: ReturnType<typeof useReissue>;
  turnedOn: () => void;
};

/** What A51 shows once the tables are loaded and the branch has at least one. */
export function TableQrBody(props: Props): ReactNode {
  const { tables, enabled, blocked, selection, template, writes, reissue } = props;
  const asking = reissue.asking;
  return (
    <>
      {enabled ? null : (
        <QrOffBanner
          busy={writes.enable.isPending}
          turnOn={() => {
            writes.enable.mutate(true, { onSuccess: props.turnedOn });
          }}
        />
      )}
      {writes.issue.isError || writes.enable.isError ? (
        <Alert tone="danger">{t('qr.writeError')}</Alert>
      ) : null}
      <div className={styles.layout}>
        <TablePicker
          {...{ tables, selection }}
          busyId={writes.issue.isPending ? writes.issue.variables : undefined}
          onIssue={reissue.request}
        />
        <TemplatePanel template={template} change={props.change} chosen={selection.chosen} />
      </div>
      {blocked ? null : <PrintArea tables={selection.chosen} template={template} />}
      {asking ? (
        <ReissueDialog
          code={asking.code}
          busy={writes.issue.isPending}
          onConfirm={() => {
            reissue.issue(asking);
          }}
          onClose={reissue.cancel}
        />
      ) : null}
    </>
  );
}
