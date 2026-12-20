import {
  MODIFIER_GROUPS_PER_PRODUCT_MAX,
  OPTION_GROUPS_PER_PRODUCT_MAX,
  type ModifierGroup,
  type OptionGroup,
} from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { ProductGroupSection } from './ProductGroupSection';
import styles from './product-editor.module.css';
import { productLinks } from './product-links';

type Props = {
  groups: { options: OptionGroup[]; modifiers: ModifierGroup[] };
  value: { options: string[]; modifiers: string[] };
  canEdit: boolean;
  groupError?: string;
  update: { options: (ids: string[]) => void; modifiers: (ids: string[]) => void };
};

const options = {
  limit: OPTION_GROUPS_PER_PRODUCT_MAX,
  manage: productLinks.options,
  title: 'products.optionGroups',
  add: 'products.addOption',
  empty: 'products.noOptions',
} as const;

const modifiers = {
  limit: MODIFIER_GROUPS_PER_PRODUCT_MAX,
  manage: productLinks.modifiers,
  title: 'products.modifierGroups',
  add: 'products.addModifier',
  empty: 'products.noModifiers',
  reorder: true,
} as const;

const list = new Intl.ListFormat('vi', { style: 'short' });

export function ProductGroups({ groups, value, canEdit, update, groupError }: Props): ReactNode {
  return (
    <div className={styles.side}>
      <ProductGroupSection
        settings={options}
        value={value.options}
        canEdit={canEdit}
        onChange={update.options}
        error={groupError}
        groups={groups.options.map((group) => ({
          ...group,
          detail: list.format(
            group.values.filter(({ deprecated }) => !deprecated).map(({ label }) => label),
          ),
        }))}
      />
      <ProductGroupSection
        settings={modifiers}
        value={value.modifiers}
        canEdit={canEdit}
        onChange={update.modifiers}
        groups={groups.modifiers.map((group) => ({
          ...group,
          detail: list.format(
            group.modifiers.filter(({ isActive }) => isActive).map(({ name }) => name),
          ),
        }))}
      />
    </div>
  );
}
