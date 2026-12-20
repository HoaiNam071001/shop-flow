import type { TableQr } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { QrSheet } from './QrSheet';
import { TemplateFields } from './TemplateFields';
import { QR_PAPERS, paginate, type QrTemplate } from './qr-template';
import styles from './table-qr.module.css';

type Props = {
  template: QrTemplate;
  change: (change: Partial<QrTemplate>) => void;
  chosen: readonly TableQr[];
};

function pageSummary(chosen: readonly TableQr[], template: QrTemplate): string {
  if (chosen.length === 0) {
    return '';
  }
  const pages = paginate(chosen, QR_PAPERS[template.paper].perPage).length;
  return tf('qr.sheetCount', { cards: chosen.length, pages });
}

/** The print template and a preview of the first printed page. */
export function TemplatePanel({ template, change, chosen }: Props): ReactNode {
  const first = paginate(chosen, QR_PAPERS[template.paper].perPage)[0] ?? [];
  return (
    <section className={styles.panel} aria-labelledby="qr-template-title">
      <div className={styles.head}>
        <h2 id="qr-template-title">{t('qr.template')}</h2>
        <span className={styles.hint} role="status">
          {pageSummary(chosen, template)}
        </span>
      </div>
      <TemplateFields template={template} change={change} />
      <div className={styles.preview}>
        {chosen.length === 0 ? (
          <p className={styles.hint}>{t('qr.pickToPreview')}</p>
        ) : (
          <QrSheet cards={first} template={template} label={t('qr.preview')} />
        )}
      </div>
      <p className={styles.hint}>{t('qr.previewNote')}</p>
    </section>
  );
}
