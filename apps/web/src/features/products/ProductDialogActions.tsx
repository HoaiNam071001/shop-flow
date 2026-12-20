import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

type Props = {
  formId: string;
  submitLabel: string;
  onClose: () => void;
  pending?: boolean;
  disabled?: boolean;
};

export function ProductDialogActions({
  formId,
  submitLabel,
  onClose,
  pending,
  disabled,
}: Props): ReactNode {
  return (
    <>
      <Button size="sm" variant="secondary" onClick={onClose} disabled={pending}>
        {t('products.cancel')}
      </Button>
      <Button size="sm" type="submit" form={formId} loading={pending} disabled={disabled}>
        {submitLabel}
      </Button>
    </>
  );
}
