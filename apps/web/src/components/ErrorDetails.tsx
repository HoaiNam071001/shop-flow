import { Button, Icon } from '@shopflow/ui';
import { type ReactNode, useState } from 'react';

import { t } from '@/i18n';

import styles from './StatusPages.module.css';

export type ErrorDetail = { label: string; value: string };

type CopyState = 'idle' | 'copied' | 'failed';

/** Error code and request id the user can copy and send to support. */
export function ErrorDetails({ details }: { details: readonly ErrorDetail[] }): ReactNode {
  const [copy, setCopy] = useState<CopyState>('idle');
  async function copyDetails(): Promise<void> {
    const text = details.map(({ label, value }) => `${label}: ${value}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopy('copied');
    } catch {
      // Clipboard access can be refused (permission, insecure origin). Say so; the values on the
      // page stay selectable for a manual copy.
      setCopy('failed');
    }
  }
  return (
    <div className={styles.support}>
      <dl className={styles.details}>
        {details.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Button
        icon={<Icon name="copy" />}
        block
        onClick={() => {
          void copyDetails();
        }}
      >
        {t('error.copy')}
      </Button>
      {copy === 'idle' ? null : (
        <p className={styles.timer} role="status">
          {t(copy === 'copied' ? 'error.copied' : 'error.copyFailed')}
        </p>
      )}
    </div>
  );
}
