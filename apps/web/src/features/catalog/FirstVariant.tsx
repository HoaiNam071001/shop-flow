import type { ReactNode } from 'react';

import { t } from '@/i18n';

import type { Fields } from './ProductForm';
import { VariantFields } from './VariantFields';
export function FirstVariant({
  props: { optionsList },
  form,
  variant,
  duplicate,
}: Fields & { duplicate: boolean }): ReactNode {
  const ids = form.watch('optionGroupIds');
  const errors = form.formState.errors;
  return (
    <>
      {optionsList.length > 0 ? (
        <fieldset>
          <legend>{t('groups')}</legend>
          {optionsList.map((group) => (
            <label key={group.id}>
              <input
                type="checkbox"
                checked={ids.includes(group.id)}
                onChange={(e) => {
                  form.setValue(
                    'optionGroupIds',
                    e.target.checked ? [...ids, group.id] : ids.filter((i) => i !== group.id),
                  );
                  if (!e.target.checked) {
                    variant.unregister(`optionValues.${group.id}`);
                  }
                }}
              />
              {group.name}
            </label>
          ))}
          {errors.optionGroupIds ? t('catalog.invalid') : null}
        </fieldset>
      ) : null}
      <VariantFields
        form={variant}
        editing={false}
        groups={optionsList.filter((g) => ids.includes(g.id))}
        duplicate={duplicate}
      />
    </>
  );
}
