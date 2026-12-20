import { Alert, Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

type Props = { busy: boolean; turnOn: () => void };

/** Guests who scan a table QR see "not open" while ordering by QR is off at the branch. */
export function QrOffBanner({ busy, turnOn }: Props): ReactNode {
  return (
    <Alert
      tone="warning"
      action={
        <Button size="sm" variant="secondary" disabled={busy} onClick={turnOn}>
          {t('qr.turnOn')}
        </Button>
      }
    >
      {t('qr.off')}
    </Alert>
  );
}
