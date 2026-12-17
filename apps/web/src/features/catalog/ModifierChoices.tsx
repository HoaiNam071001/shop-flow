import {
  MODIFIER_GROUPS_PER_PRODUCT_MAX,
  type ModifierGroup,
  type UpdateProductModifierGroups,
} from '@shopflow/contracts';
import type { ReactNode } from 'react';
import { useController } from 'react-hook-form';

import { t } from '@/i18n';

import styles from './catalog.module.css';

export function ModifierChoices({ groups }: { groups: ModifierGroup[] }): ReactNode {
  const { field, fieldState } = useController<UpdateProductModifierGroups, 'modifierGroupIds'>({
    name: 'modifierGroupIds',
  });
  const ids = field.value;
  function toggle(id: string): void {
    field.onChange(ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]);
  }
  return (
    <fieldset>
      <legend>{t('modifierHint')}</legend>
      {groups.map(({ id, name }) => {
        const position = ids.indexOf(id) + 1;
        return (
          <label className={styles.choice} key={id}>
            <input
              type="checkbox"
              checked={position > 0}
              disabled={!position && ids.length >= MODIFIER_GROUPS_PER_PRODUCT_MAX}
              onChange={() => {
                toggle(id);
              }}
            />
            {position > 0 ? <strong>{position} </strong> : null}
            {name}
          </label>
        );
      })}
      {fieldState.invalid ? <span role="alert">{t('catalog.invalid')}</span> : null}
    </fieldset>
  );
}
