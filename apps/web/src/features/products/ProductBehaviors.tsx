import type { ProductType } from '@shopflow/contracts';
import { Badge } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { SettingsLink } from '@/components/SettingsLink';
import { t, type MessageKey } from '@/i18n';

import { productLinks } from './product-links';
import { HAS_OPTIONS } from './product-lookups';
import styles from './products.module.css';

const labels: Record<string, MessageKey> = {
  [HAS_OPTIONS]: 'products.options',
  has_recipe: 'productTypes.recipe',
  track_lot: 'productTypes.lot',
  track_serial: 'productTypes.serial',
};

export function ProductBehaviors({ definition }: { definition?: ProductType }): ReactNode {
  const enabled = Object.entries(definition?.behaviors ?? {}).filter(([, active]) => active);
  return (
    <div className={styles.toolbar}>
      <strong>{t('products.behaviors')}</strong>
      {enabled.length ? (
        enabled.map(([key]) => {
          const label = labels[key];
          return <Badge key={key}>{label ? t(label) : key}</Badge>;
        })
      ) : (
        <small>{t('products.noBehaviors')}</small>
      )}
      <SettingsLink link={productLinks.types} />
    </div>
  );
}
