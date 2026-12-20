import {
  productSchema,
  updateProductSchema,
  type Product,
  type UpdateProduct,
} from '@shopflow/contracts';
import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { useState } from 'react';

import { patchJson } from '@/lib/api-client';
import { PRODUCTS_PATH, productPath } from '@/lib/catalog-api';

import type { ProductAccess } from './product-access';
import { useProductList, useProductLookups } from './product-queries';
import { useProductFilters } from './use-product-filters';

type ProductWrite = { id: string; update: UpdateProduct };
type Action = { mode: 'stop' | 'scope'; product: Product };

type ProductListScreen = {
  filters: ReturnType<typeof useProductFilters>;
  lookups: ReturnType<typeof useProductLookups>;
  list: ReturnType<typeof useProductList>;
  action?: Action;
  change: UseMutationResult<Product, Error, ProductWrite>;
  open: (action: Action) => void;
  close: () => void;
  status: (product: Product) => void;
};

export function useProductListScreen(access: ProductAccess): ProductListScreen {
  const filters = useProductFilters();
  const lookups = useProductLookups(access);
  const list = useProductList(access, filters.query);
  const [action, setAction] = useState<Action>();
  const client = useQueryClient();
  const change = useMutation({
    mutationFn: ({ id, update }: ProductWrite) =>
      patchJson(productPath(id), productSchema, {
        token: access.token,
        body: updateProductSchema.parse(update),
      }),
    onSuccess: async (product) => {
      client.setQueryData([PRODUCTS_PATH, access.userId, product.id], product);
      await client.invalidateQueries({ queryKey: [PRODUCTS_PATH, access.userId, 'list'] });
      setAction(undefined);
    },
  });
  function open(next: Action): void {
    change.reset();
    setAction(next);
  }
  function status(product: Product): void {
    if (product.status === 'active') {
      open({ mode: 'stop', product });
    } else {
      change.mutate({ id: product.id, update: { status: 'active' } });
    }
  }
  function close(): void {
    if (!change.isPending) {
      setAction(undefined);
      change.reset();
    }
  }
  return { filters, lookups, list, action, open, close, change, status };
}
