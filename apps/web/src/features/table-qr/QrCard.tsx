import type { ReactNode } from 'react';

import { BrandMark } from '@/components/BrandMark';
import { QrSvg } from '@/components/QrSvg';
import { t } from '@/i18n';

import type { QrTemplate } from './qr-template';
import styles from './table-qr.module.css';

type Props = { code: string; url: string; template: QrTemplate };

/** One table's printed card: title, QR, instruction line, table code and Wi-Fi. */
export function QrCard({ code, url, template }: Props): ReactNode {
  return (
    <div className={styles.card}>
      {template.logo ? <BrandMark /> : null}
      {template.title ? <b>{template.title}</b> : null}
      <QrSvg text={url} label={`${t('qr.imageLabel')} ${code}`} />
      {template.line ? <small>{template.line}</small> : null}
      {template.code ? <span className={styles.cardCode}>{code}</span> : null}
      {template.wifi ? <small>{`${t('qr.wifiPrefix')} ${template.wifi}`}</small> : null}
    </div>
  );
}
