import type {
  Branch,
  Category,
  ModifierGroup,
  OptionGroup,
  Product,
  ProductType,
} from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import { vi } from 'vitest';

import { ROUTES } from '@/app/routes';
import { BRANCHES_PATH } from '@/lib/branches';
import {
  CATEGORIES_PATH,
  MODIFIER_GROUPS_PATH,
  OPTION_GROUPS_PATH,
  PRODUCTS_PATH,
  PRODUCT_TYPES_PATH,
  productPath,
} from '@/lib/catalog-api';

import { ProductDetailScreen } from './ProductDetailScreen';
import { ProductsScreen } from './ProductsScreen';
import { definition } from './definition.fixture';
import type { ProductFrame } from './product-access';

export const TYPE_ID = '0198a000-0000-7000-8000-0000000000c1';
export const PRODUCT_ID = '0198a000-0000-7000-8000-0000000000c2';
export const BRANCH_A = '0198a000-0000-7000-8000-0000000000c3';
export const BRANCH_B = '0198a000-0000-7000-8000-0000000000c4';
const CATEGORY_ID = '0198a000-0000-7000-8000-0000000000c5';

export const typeRecord: ProductType = {
  id: TYPE_ID,
  key: 'drink',
  name: 'Đồ uống',
  behaviors: {},
  isActive: true,
  attributes: [definition('sweet', { label: 'Có đường', dataType: 'boolean', filterable: true })],
};
export const product: Product = {
  id: PRODUCT_ID,
  productTypeId: TYPE_ID,
  name: 'Trà đào',
  status: 'draft',
  taxRateBps: 825,
  categoryId: CATEGORY_ID,
  imageUrl: null,
  attributes: {},
  scope: { mode: 'all', branchIds: [] },
  optionGroupIds: [],
  modifierGroupIds: [],
  variants: [
    {
      id: PRODUCT_ID,
      sku: 'TEA-1',
      barcode: null,
      optionValues: {},
      basePrice: 12000,
      isActive: true,
      sort: 0,
    },
  ],
};
export const branches: Branch[] = [
  {
    id: BRANCH_A,
    name: 'Trung tâm',
    code: 'tt',
    timezone: 'Asia/Ho_Chi_Minh',
    pricesIncludeTax: true,
    address: 'Lê Lợi',
  },
  {
    id: BRANCH_B,
    name: 'Quận 7',
    code: 'q7',
    timezone: 'Asia/Ho_Chi_Minh',
    pricesIncludeTax: true,
  },
];
const category: Category = {
  id: CATEGORY_ID,
  parentId: null,
  name: 'Trà',
  sort: 0,
  isActive: true,
  productCount: 1,
};

export function page(items: unknown[], nextCursor: string | null = null): Response {
  return Response.json({ items, nextCursor });
}

export function errorResponse(status: number, code: string): Response {
  return Response.json({ error: { code, message: code, requestId: 'test' } }, { status });
}

type Handler = (url: URL, init: RequestInit) => Response | Promise<Response> | undefined;
type Options = {
  route?: string;
  manage?: boolean;
  types?: ProductType[];
  optionGroups?: OptionGroup[];
  modifiers?: ModifierGroup[];
  handler?: Handler;
};

const frame: ProductFrame = (actions, content, heading) => (
  <>
    <header>
      {heading?.crumb}
      <h1>{heading?.title}</h1>
      {actions}
    </header>
    <main>{content}</main>
  </>
);

export function mountProducts({
  route = ROUTES.products,
  manage = true,
  types = [typeRecord],
  optionGroups = [],
  modifiers = [],
  handler,
}: Options = {}): RenderResult {
  window.history.replaceState(null, '', route);
  vi.stubGlobal('fetch', (raw: string, init: RequestInit): Promise<Response> => {
    const url = new URL(raw);
    const custom = handler?.(url, init);
    if (custom !== undefined) {
      return Promise.resolve(custom);
    }
    const responses = new Map<string, () => Response>([
      [PRODUCT_TYPES_PATH, () => page(types)],
      [OPTION_GROUPS_PATH, () => page(optionGroups)],
      [MODIFIER_GROUPS_PATH, () => page(modifiers)],
      [CATEGORIES_PATH, () => Response.json([category])],
      [BRANCHES_PATH, () => page(branches)],
      [PRODUCTS_PATH, () => page([product])],
      [productPath(product.id), () => Response.json(product)],
    ]);
    return Promise.resolve(responses.get(url.pathname)?.() ?? new Response(null, { status: 404 }));
  });
  const access = { token: 'test-token', userId: TYPE_ID, manage };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      {route === ROUTES.products ? (
        <ProductsScreen access={access} frame={frame} />
      ) : (
        <ProductDetailScreen
          access={access}
          frame={frame}
          id={route === ROUTES.create ? undefined : PRODUCT_ID}
        />
      )}
    </QueryClientProvider>,
  );
}

export function requestBody(init: RequestInit): unknown {
  return typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
}
