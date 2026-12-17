import type { AddOrderItem, ModifierGroup } from '@shopflow/contracts';
import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { t } from '@/i18n';
type Props = { group: ModifierGroup; form: UseFormReturn<AddOrderItem>; modifierIds: string[] };
export function Choices({ group, form, modifierIds }: Props): ReactNode {
  const count = group.modifiers.filter((m) => modifierIds.includes(m.id)).length;
  function toggle(id: string, checked: boolean) {
    form.setValue(
      'modifierIds',
      checked ? [...modifierIds, id] : modifierIds.filter((x) => x !== id),
    );
  }
  return (
    <fieldset>
      <legend>
        {group.name} · {t('limits')} {group.minSelect}–{group.maxSelect}
      </legend>
      {group.modifiers
        .filter((m) => m.isActive)
        .map((m) => (
          <label key={m.id}>
            <input
              type="checkbox"
              checked={modifierIds.includes(m.id)}
              disabled={count >= group.maxSelect && !modifierIds.includes(m.id)}
              onChange={(e) => {
                toggle(m.id, e.target.checked);
              }}
            />
            {m.name} · {formatMoney(m.priceDelta)}
          </label>
        ))}
    </fieldset>
  );
}
