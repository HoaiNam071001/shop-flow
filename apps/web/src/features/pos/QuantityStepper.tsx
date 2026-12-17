import { Button } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

type Props = {
  busy: boolean;
  value: number;
  min: number;
  max: number;
  update: (quantity: number) => void;
};
export function QuantityStepper({ busy, value, min, max, update }: Props): ReactNode {
  return (
    <>
      <Button
        aria-label={t('minus')}
        disabled={busy || value <= min}
        onClick={() => {
          update(value - 1);
        }}
      >
        −
      </Button>
      {min === 0 && (
        <span>
          {value} / {max}
        </span>
      )}
      <Button
        aria-label={t('plus')}
        disabled={busy || value >= max}
        onClick={() => {
          update(value + 1);
        }}
      >
        +
      </Button>
    </>
  );
}
