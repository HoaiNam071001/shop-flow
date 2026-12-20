import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './floor-editor.module.css';
import type { FloorZone } from './floor-geometry';

type Props = {
  zones: FloorZone[];
  index: number;
  select: (index: number) => void;
  disabled: boolean;
};

export function ZoneTabs({ zones, index, select, disabled }: Props): ReactNode {
  return (
    <nav className={styles.tabs} aria-label={t('floor.zones')}>
      {zones.map((zone, i) => (
        <Button
          key={zone.key ?? zone.id ?? zone.name}
          size="sm"
          variant="ghost"
          aria-pressed={index === i}
          disabled={disabled}
          onClick={() => {
            select(i);
          }}
        >
          {zone.name}
        </Button>
      ))}
    </nav>
  );
}
