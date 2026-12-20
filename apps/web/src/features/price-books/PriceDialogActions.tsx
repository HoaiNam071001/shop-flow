import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

type Action = { label: string; disabled?: boolean } & (
  { click: () => void; form?: never } | { form: string; click?: never }
);
type Props = { close: () => void; secondary?: Action; primary: Action };

export function PriceDialogActions({ close, secondary, primary }: Props): ReactNode {
  return (
    <>
      <Button size="sm" variant="secondary" onClick={close}>
        {t('prices.cancel')}
      </Button>
      {secondary && (
        <Button
          size="sm"
          variant="secondary"
          disabled={secondary.disabled}
          onClick={secondary.click}
          type={secondary.form ? 'submit' : 'button'}
          form={secondary.form}
        >
          {secondary.label}
        </Button>
      )}
      <Button
        size="sm"
        variant="primary"
        disabled={primary.disabled}
        onClick={primary.click}
        type={primary.form ? 'submit' : 'button'}
        form={primary.form}
      >
        {primary.label}
      </Button>
    </>
  );
}
