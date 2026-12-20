import type { PriceLine } from '@shopflow/contracts';
import { Modal } from '@shopflow/ui';
import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';

import { CheckboxGroup } from '@/components/CheckboxGroup';
import { SettingsLink } from '@/components/SettingsLink';
import { t, tf } from '@/i18n';

import { PriceDialogActions } from './PriceDialogActions';
import { PricePickerResults } from './PricePickerResults';
import { PriceVariantFilters } from './PriceVariantFilters';
import { priceLinks, type PriceBookAccess } from './price-book-access';
import styles from './price-books.module.css';
import { variantLabel } from './price-lines';
import { usePricePicker } from './use-price-picker';

type Props = {
  access: PriceBookAccess;
  existing: ReadonlySet<string>;
  onApply: (lines: PriceLine[]) => void;
  close: () => void;
};

export function PriceVariantPicker({ access, existing, onApply, close }: Props): ReactNode {
  const state = usePricePicker(access);
  const { variants, rows, selected, select } = state;
  const options = rows.map((variant) => ({
    value: variant.variantId,
    disabled: existing.has(variant.variantId),
    label: tf(existing.has(variant.variantId) ? 'prices.pickExisting' : 'prices.pickLabel', {
      variant: variantLabel(variant),
      price: formatMoney(variant.basePrice),
    }),
  }));
  const count = selected.length;
  return (
    <Modal
      open
      size="lg"
      title={t('prices.choose')}
      closeLabel={t('close')}
      onClose={close}
      footer={
        <PriceDialogActions
          close={close}
          primary={{
            label: count ? tf('prices.addVariants', { count }) : t('prices.addSelected'),
            disabled: !count,
            click: () => {
              onApply(selected.map((row) => ({ ...row, price: row.basePrice })));
            },
          }}
        />
      }
    >
      <div className={styles.fields}>
        <SettingsLink link={priceLinks.products} />
        <PriceVariantFilters state={state} />
        <PricePickerResults query={variants} count={rows.length}>
          <div className={styles.scroll}>
            <CheckboxGroup
              label={t('prices.variants')}
              options={options}
              value={selected.map(({ variantId }) => variantId)}
              onChange={select}
            />
          </div>
        </PricePickerResults>
      </div>
    </Modal>
  );
}
