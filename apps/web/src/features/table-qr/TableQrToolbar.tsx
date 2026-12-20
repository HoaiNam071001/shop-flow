import { Button, buttonClassName } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

type Props = { disabled: boolean; onPrint: (pdf: boolean) => void };

export function TableQrToolbar({ disabled, onPrint }: Props): ReactNode {
  return (
    <>
      <a
        className={buttonClassName({ size: 'sm', variant: 'secondary' })}
        href={ROUTES.floorEditor}
      >
        {t('qr.backToFloor')}
      </a>
      <Button
        size="sm"
        variant="secondary"
        disabled={disabled}
        onClick={() => {
          onPrint(true);
        }}
      >
        {t('qr.pdf')}
      </Button>
      <Button
        size="sm"
        disabled={disabled}
        onClick={() => {
          onPrint(false);
        }}
      >
        {t('qr.print')}
      </Button>
    </>
  );
}
