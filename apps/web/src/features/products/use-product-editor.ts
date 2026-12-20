import type { Product, ProductType } from '@shopflow/contracts';
import { useState } from 'react';

import { ROUTES } from '@/app/routes';

import type { ProductAccess } from './product-access';
import type { ProductTab } from './product-tabs';
import { useProductDraft, type Draft } from './use-product-draft';
import { useProductLeave, type ProductLeave } from './use-product-leave';
import { useProductSave, type ProductSave } from './use-product-save';

type Inputs = { access: ProductAccess; types: ProductType[]; product?: Product };
export type ProductEditorState = Draft &
  ProductSave & {
    tab: ProductTab;
    setTab: (tab: ProductTab) => void;
    leave: ProductLeave;
  };

export function useProductEditor({ access, types, product }: Inputs): ProductEditorState {
  const draft = useProductDraft(product, types);
  const [tab, setTab] = useState<ProductTab>('general');
  const write = useProductSave(draft, access, product, setTab);
  const route = product ? ROUTES.edit(product.id) : ROUTES.create;
  const leave = useProductLeave(route, draft.dirty, write.busy);
  return {
    ...draft,
    ...write,
    tab,
    setTab,
    leave,
    save: async () => {
      const saved = await write.save();
      if (saved && !product) {
        leave.leave(ROUTES.edit(saved.id));
      }
      return saved;
    },
  };
}
