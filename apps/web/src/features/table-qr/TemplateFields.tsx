import { Dropdown, Switch, TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import {
  QR_LINE_MAX,
  QR_PAPER_IDS,
  QR_TITLE_MAX,
  QR_WIFI_MAX,
  type QrTemplate,
} from './qr-template';
import styles from './table-qr.module.css';

type Props = { template: QrTemplate; change: (change: Partial<QrTemplate>) => void };

function isPaper(value: string): value is QrTemplate['paper'] {
  return QR_PAPER_IDS.some((paper) => paper === value);
}

type TextKey = 'title' | 'line' | 'wifi';
const TEXT_FIELDS: { key: TextKey; max: number }[] = [
  { key: 'title', max: QR_TITLE_MAX },
  { key: 'line', max: QR_LINE_MAX },
  { key: 'wifi', max: QR_WIFI_MAX },
];

/** Paper size, wording and the logo and code switches of the printed card. */
export function TemplateFields({ template, change }: Props): ReactNode {
  return (
    <>
      <div className={styles.fields}>
        <Dropdown
          label={t('qr.paper')}
          value={template.paper}
          options={QR_PAPER_IDS.map((value) => ({ value, label: t(`qr.paper.${value}`) }))}
          onChange={(value) => {
            if (isPaper(value)) {
              change({ paper: value });
            }
          }}
        />
        {TEXT_FIELDS.map(({ key, max }) => (
          <TextField
            key={key}
            label={t(`qr.${key}`)}
            maxLength={max}
            placeholder={key === 'wifi' ? t('qr.wifiPlaceholder') : undefined}
            value={template[key]}
            onChange={(event) => {
              change({ [key]: event.target.value });
            }}
          />
        ))}
      </div>
      <div className={styles.checks}>
        <Switch
          label={t('qr.logo')}
          checked={template.logo}
          onChange={(logo) => {
            change({ logo });
          }}
        />
        <Switch
          label={t('qr.showCode')}
          checked={template.code}
          onChange={(code) => {
            change({ code });
          }}
        />
      </div>
    </>
  );
}
