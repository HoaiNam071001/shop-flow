import { PAGE_SIZE_DEFAULT, PRODUCT_STATUSES, type ProductListQuery } from '@shopflow/contracts';
import { useState } from 'react';

import { EMPTY } from './product-lookups';

type Filters = {
  q: string;
  productTypeId: string;
  categoryId: string;
  branchId: string;
  attributeKey: string;
  attributeValue: string;
  status: string;
};

const initial: Filters = {
  q: EMPTY,
  productTypeId: EMPTY,
  categoryId: EMPTY,
  branchId: EMPTY,
  attributeKey: EMPTY,
  attributeValue: EMPTY,
  status: EMPTY,
};

function queryFor(value: Filters): ProductListQuery {
  const { q, productTypeId, categoryId, branchId, attributeKey, attributeValue, status } = value;
  const attribute = productTypeId && attributeKey && attributeValue.trim();
  return {
    limit: PAGE_SIZE_DEFAULT,
    q: q.trim() || undefined,
    productTypeId: productTypeId || undefined,
    categoryId: categoryId || undefined,
    branchId: branchId || undefined,
    attributeKey: attribute ? attributeKey : undefined,
    attributeValue: attribute ? attributeValue.trim() : undefined,
    status: PRODUCT_STATUSES.find((option) => option === status),
  };
}

type ProductFilters = {
  filters: Filters;
  change: (key: keyof Filters, value: string) => void;
  query: ProductListQuery;
  filtered: boolean;
};

export function useProductFilters(): ProductFilters {
  const [filters, setFilters] = useState(initial);
  function change(key: keyof Filters, value: string): void {
    setFilters((previous) => ({
      ...previous,
      ...(key === 'productTypeId' ? { attributeKey: EMPTY } : {}),
      ...(key === 'productTypeId' || key === 'attributeKey' ? { attributeValue: EMPTY } : {}),
      [key]: value,
    }));
  }
  const query = queryFor(filters);
  const filtered = Boolean(
    query.q ?? query.status ?? query.branchId ?? query.categoryId ?? query.productTypeId,
  );
  return { filters, change, query, filtered };
}
