import { Alert, Button } from '@shopflow/ui';
import { useEffect, useRef, type ReactNode } from 'react';

import { t, tf } from '@/i18n';

export type Retry = { run: () => void; editKey: boolean; pending: boolean; focus: boolean };

type Props = { label: string; attributeKey: string; retry: Retry };

export function AttributeRetry({ label, attributeKey, retry }: Props): ReactNode {
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (retry.focus) {
      alert.current?.querySelector('button')?.focus();
    }
  }, [retry.focus]);
  return (
    <div ref={alert}>
      <Alert
        tone="danger"
        action={
          <Button
            size="sm"
            variant="secondary"
            disabled={retry.pending}
            aria-label={tf('productTypes.retryAttribute', { label })}
            onClick={retry.run}
          >
            {t('error.retry')}
          </Button>
        }
      >
        {tf('productTypes.partial', { label, key: attributeKey })}
      </Alert>
    </div>
  );
}
