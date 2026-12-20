import { Alert, Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

type Props = { busy: boolean; retry: () => void };

export function QrLoadError({ busy, retry }: Props): ReactNode {
  return (
    <Alert tone="danger">
      {t('qr.loadError')}
      <Button size="sm" variant="secondary" disabled={busy} onClick={retry}>
        {t('error.retry')}
      </Button>
    </Alert>
  );
}
