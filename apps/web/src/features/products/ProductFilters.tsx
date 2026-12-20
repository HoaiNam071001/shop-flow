import {
  PRODUCT_SEARCH_MAX_LENGTH,
  type Branch,
  type Category,
  type ProductType,
} from '@shopflow/contracts';
import { Dropdown, SearchField, SegmentedControl } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf, type MessageKey } from '@/i18n';

import { AttributeFilter } from './AttributeFilter';
import { productLinks } from './product-links';
import { categoryOptions, EMPTY, productStatusLabel } from './product-lookups';
import styles from './products.module.css';
import type { useProductFilters } from './use-product-filters';

type Props = {
  state: ReturnType<typeof useProductFilters>;
  definitions: ProductType[];
  categories: Category[];
  branches: Branch[];
  count?: number;
};

const status = [EMPTY, 'active', 'draft', 'discontinued'] as const;

function allOption(key: MessageKey): { value: string; label: string } {
  return { value: EMPTY, label: t(key) };
}

function filterChoices(
  { definitions, categories, branches }: Pick<Props, 'definitions' | 'categories' | 'branches'>,
  type?: ProductType,
) {
  return [
    {
      key: 'productTypeId',
      label: 'products.type',
      manage: productLinks.types,
      all: 'products.allTypes',
      entries: definitions.map(({ id, name }) => ({ value: id, label: name })),
    },
    {
      key: 'categoryId',
      label: 'products.category',
      manage: productLinks.categories,
      all: 'products.allCategories',
      entries: categoryOptions(categories),
    },
    {
      key: 'branchId',
      label: 'products.branch',
      manage: productLinks.branches,
      all: 'products.allBranches',
      entries: branches.map(({ id, name }) => ({ value: id, label: name })),
    },
    {
      key: 'attributeKey',
      label: 'products.attribute',
      manage: productLinks.attributes,
      all: 'products.allAttributes',
      entries:
        type?.attributes
          .filter(({ filterable }) => filterable)
          .map(({ key, label }) => ({ value: key, label })) ?? [],
    },
  ] as const;
}

function configuredFilters({ definitions, categories, branches, state }: Props): ReactNode {
  const type = definitions.find(({ id }) => id === state.filters.productTypeId);
  const fields = filterChoices({ definitions, categories, branches }, type);
  return fields.map(({ key, label, manage, all, entries }) => {
    const needsType = key === 'attributeKey' && type === undefined;
    return (
      <div
        key={key}
        className={styles.filterField}
        title={needsType ? t('products.pickType') : undefined}
      >
        <Dropdown
          label={t(label)}
          hideLabel
          value={state.filters[key]}
          manage={manage}
          disabled={needsType}
          options={[allOption(all), ...entries]}
          onChange={(value) => {
            state.change(key, value);
          }}
        />
      </div>
    );
  });
}

export function ProductFilters(props: Props): ReactNode {
  const { state, definitions, count } = props;
  const { filters, change } = state;
  const type = definitions.find(({ id }) => id === filters.productTypeId);
  const attribute = type?.attributes.find(
    ({ key, filterable }) => filterable && key === filters.attributeKey,
  );
  return (
    <div className={styles.filters}>
      <SearchField
        label={t('products.search')}
        placeholder={t('products.search')}
        maxLength={PRODUCT_SEARCH_MAX_LENGTH}
        onSearch={(value) => {
          change('q', value);
        }}
      />
      {configuredFilters(props)}
      {attribute ? (
        <div className={styles.filterField}>
          <AttributeFilter
            key={attribute.id}
            definition={attribute}
            value={filters.attributeValue}
            change={(value) => {
              change('attributeValue', value);
            }}
          />
        </div>
      ) : null}
      <SegmentedControl
        label={t('status')}
        value={filters.status}
        options={status.map((value) => ({
          value,
          label: value === EMPTY ? t('products.all') : productStatusLabel(value),
        }))}
        onChange={(value) => {
          change('status', value);
        }}
      />
      {count === undefined ? null : (
        <small className={styles.count} role="status">
          {tf('products.count', { count })}
        </small>
      )}
    </div>
  );
}
