import type { ProductType } from '@shopflow/contracts';
import { Badge } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

import { t, type MessageKey } from '@/i18n';

import styles from './product-editor.module.css';
import { HAS_OPTIONS } from './product-lookups';

const labels: Record<string, MessageKey> = {
  [HAS_OPTIONS]: 'products.options',
  has_recipe: 'productTypes.recipe',
  track_lot: 'productTypes.lot',
  track_serial: 'productTypes.serial',
};

export function ProductBehaviors({ definition }: { definition?: ProductType }): ReactNode {
  const heading = useId();
  const enabled = Object.entries(definition?.behaviors ?? {}).filter(([, active]) => active);
  return (
    <div className={styles.behaviors}>
      <strong id={heading}>{t('products.behaviors')}</strong>
      {enabled.length ? (
        <ul aria-labelledby={heading}>
          {enabled.map(([key]) => {
            const label = labels[key];
            return (
              <li key={key}>
                <Badge>{label ? t(label) : key}</Badge>
              </li>
            );
          })}
        </ul>
      ) : (
        <small className="sf-hint">{t('products.noBehaviors')}</small>
      )}
    </div>
  );
}
