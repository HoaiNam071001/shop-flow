import type { Station } from '@shopflow/contracts';
import { Badge } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { ColorDot } from './ColorDot';
import styles from './stations.module.css';

export function StationName({
  station,
  isDefault,
}: {
  station: Station;
  isDefault: boolean;
}): ReactNode {
  return (
    <span className={styles.chips}>
      <ColorDot color={station.color} />
      <b>{station.name}</b>
      {isDefault ? <Badge tone="info">{t('stations.isDefault')}</Badge> : null}
    </span>
  );
}
