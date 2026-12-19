import type { ModifierGroup } from '@shopflow/contracts';
import { Badge } from '@shopflow/ui';
import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';

import { tf } from '@/i18n';

import { bySort } from './modifier-group-form';
import styles from './modifier-groups.module.css';

const MAX_VISIBLE_VALUES = 4;

export function ModifierGroupBadges({ group }: { group: ModifierGroup }): ReactNode {
  const active = group.modifiers.filter((value) => value.isActive).sort(bySort);
  const inactive = group.modifiers.length - active.length;
  const more = active.length - MAX_VISIBLE_VALUES;
  return (
    <div className={styles.badges}>
      {active.slice(0, MAX_VISIBLE_VALUES).map(({ id, name, priceDelta }) => (
        <Badge key={id}>
          {priceDelta > 0
            ? tf('modifierGroups.priceTag', { name, price: formatMoney(priceDelta) })
            : name}
        </Badge>
      ))}
      {more > 0 ? <Badge tone="info">{tf('modifierGroups.more', { count: more })}</Badge> : null}
      {inactive > 0 ? (
        <span className={styles.hint}>
          {tf('modifierGroups.inactiveCount', { count: inactive })}
        </span>
      ) : null}
    </div>
  );
}
