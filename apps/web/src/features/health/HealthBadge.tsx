import { Badge } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { useHealth } from './use-health';

export function HealthBadge(): ReactNode {
  const { isPending, isError } = useHealth();
  if (isPending) {
    return <Badge dot>{t('health.checking')}</Badge>;
  }
  return isError ? (
    <Badge tone="danger" dot>
      {t('health.down')}
    </Badge>
  ) : (
    <Badge tone="success" dot>
      {t('health.ok')}
    </Badge>
  );
}
