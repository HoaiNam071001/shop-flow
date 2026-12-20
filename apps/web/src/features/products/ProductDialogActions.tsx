import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import buttonStyles from './product-buttons.module.css';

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
    <div className={buttonStyles.footerActions}>
      <Button size="sm" variant="secondary" onClick={onClose} disabled={pending}>
        {t('products.cancel')}
      </Button>
      <Button
        size="sm"
        variant="primary"
        type="submit"
        form={formId}
        loading={pending}
        disabled={disabled}
      >
        {submitLabel}
      </Button>
    </div>
  );
}
