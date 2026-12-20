import { ATTRIBUTE_FILTER_VALUE_MAX, type AttributeDefinition } from '@shopflow/contracts';
import { Dropdown, SearchField } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { productLinks } from './product-links';
import { EMPTY } from './product-lookups';

type Props = { definition: AttributeDefinition; value: string; change: (value: string) => void };

export function AttributeFilter({ definition, value, change }: Props): ReactNode {
  const boolean = definition.dataType === 'boolean';
  const options = boolean
    ? [
        { value: 'true', label: t('products.yes') },
        { value: 'false', label: t('products.no') },
      ]
    : definition.options;
  if (options) {
    return (
      <Dropdown
        label={t('products.attributeValue')}
        hideLabel
        value={value}
        onChange={change}
        manage={boolean ? undefined : productLinks.attributes}
        options={[{ value: EMPTY, label: t('products.allValues') }, ...options]}
      />
    );
  }
  return (
    <SearchField
      label={t('products.attributeValue')}
      placeholder={t('products.attributeValue')}
      maxLength={ATTRIBUTE_FILTER_VALUE_MAX}
      onSearch={change}
    />
  );
}
