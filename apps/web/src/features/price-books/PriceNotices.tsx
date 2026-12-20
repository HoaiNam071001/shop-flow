import { Toast, ToastRegion } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

export type PriceNotice = { text: string; id: number };
export function PriceNotices({ notice }: { notice?: PriceNotice }): ReactNode {
  return (
    <ToastRegion label={t('nav.priceBooks')}>
      {notice && (
        <Toast key={notice.id} title={notice.text} tone="success" closeLabel={t('close')} />
      )}
    </ToastRegion>
  );
}
