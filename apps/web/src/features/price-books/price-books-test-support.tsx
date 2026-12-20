import {
  branchSchema,
  createPriceBookSchema,
  priceDraftSchema,
  type PriceBookListRow,
  type PriceLine,
} from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, vi } from 'vitest';

import { ROUTES, useRoute } from '@/app/routes';
import { CATEGORIES_PATH } from '@/lib/catalog-api';

import { PriceBooksScreen } from './PriceBooksScreen';
import type { PriceBookAccess, PriceBookFrame } from './price-book-access';
import { PRICE_BOOKS, PRICE_VARIANTS, priceBookPath } from './price-queries';

export const BRANCH = '0198a000-0000-7000-8000-0000000000b1';
export const OTHER_BRANCH = '0198a000-0000-7000-8000-0000000000b2';
export const BOOK = '0198a000-0000-7000-8000-0000000000c1';
export const OTHER_BOOK = '0198a000-0000-7000-8000-0000000000c2';
export const SKU = '0198a000-0000-7000-8000-0000000000d1';
export const OTHER_SKU = '0198a000-0000-7000-8000-0000000000d2';
export const CATEGORY = '0198a000-0000-7000-8000-0000000000e1';
export const NOW = '2026-12-20T07:30:00Z';
export const LINE = {
  variantId: SKU,
  sku: 'CF-SUA-M',
  optionLabel: 'Size M',
  productName: 'Cà phê sữa đá',
  basePrice: 35000,
  price: 34400,
};
export const OTHER_LINE = {
  ...LINE,
  variantId: OTHER_SKU,
  sku: 'CF-SUA-L',
  optionLabel: 'Size L',
  basePrice: 42000,
  price: 44000,
};
export const PRICE_BOOK = { ...createPriceBookSchema.parse({ name: 'Giá chung' }), id: BOOK };
export const LIST_ROW = {
  ...PRICE_BOOK,
  itemCount: 1,
  status: 'active',
  conflict: null,
} satisfies PriceBookListRow;
export const DETAIL = { ...PRICE_BOOK, items: [LINE], nextCursor: null };
const branches = [BRANCH, OTHER_BRANCH].map((id, index) =>
  branchSchema.parse({
    id,
    name: index ? 'CN Quận 7' : 'CN Trung tâm',
    code: index ? 'q7' : 'tt',
    address: null,
    isActive: true,
    pricesIncludeTax: true,
    enabledModules: [],
    openingHours: null,
    timezone: 'Asia/Ho_Chi_Minh',
  }),
);

type Respond = (url: URL, request: RequestInit) => Response | Promise<Response>;
const frame: PriceBookFrame = (actions, content, page) => (
  <>
    <nav aria-label="Điều hướng">
      <a href={ROUTES.categories}>Danh mục</a>
    </nav>
    <header>
      <h1>{page?.title ?? 'Bảng giá'}</h1>
      {page?.crumb}
      {actions}
    </header>
    <main>{content}</main>
  </>
);
function Screen({ access }: { access: PriceBookAccess }): ReactNode {
  const route = useRoute();
  return route === ROUTES.categories ? (
    <h1>Danh mục</h1>
  ) : (
    <PriceBooksScreen access={access} route={route} frame={frame} />
  );
}
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', ROUTES.home);
});

type Fetch = (url: string, request: RequestInit) => ReturnType<Respond>;
type Mounted = { user: ReturnType<typeof userEvent.setup>; fetch: ReturnType<typeof vi.fn<Fetch>> };

export function mount(
  respond: Respond,
  route: string = ROUTES.priceBooks,
  overrides: Partial<PriceBookAccess> = {},
): Mounted {
  window.history.replaceState(null, '', route);
  const fetch = vi.fn((url: string, request: RequestInit) => respond(new URL(url), request));
  vi.stubGlobal('fetch', fetch);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const access = {
    token: 'token',
    userId: BOOK,
    branches,
    currentBranch: BRANCH,
    manage: true,
    ...overrides,
  };
  render(
    <QueryClientProvider client={client}>
      <Screen access={access} />
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), fetch };
}
export function page(
  items: PriceBookListRow[],
  nextCursor: string | null = null,
  total = items.length,
): Response {
  return Response.json({ items, nextCursor, total, now: NOW });
}
export function body(request: RequestInit): unknown {
  return typeof request.body === 'string' ? JSON.parse(request.body) : undefined;
}
export function manageApi(url: URL, request: RequestInit): Response {
  if (url.pathname === PRICE_VARIANTS) {
    return Response.json({ items: [LINE, OTHER_LINE], nextCursor: null });
  }
  if (url.pathname === CATEGORIES_PATH) {
    return Response.json([
      { id: CATEGORY, name: 'Cà phê', parentId: null, sort: 0, isActive: true },
    ]);
  }
  if (url.pathname === `${PRICE_BOOKS}/resolve-skus`) {
    return Response.json({ items: [{ ...LINE, requestedSku: LINE.sku }], missing: ['MISSING'] });
  }
  if (url.pathname.endsWith('/draft')) {
    return Response.json({ ...priceDraftSchema.parse(body(request)).book, id: BOOK });
  }
  if (url.pathname === priceBookPath(BOOK)) {
    return Response.json(DETAIL);
  }
  return page([LIST_ROW]);
}

type User = ReturnType<typeof userEvent.setup>;
export async function click(user: User, name: string): Promise<void> {
  await user.click(await screen.findByRole('button', { name }));
}
export async function choose(user: User, label: string, name: string): Promise<void> {
  await user.click(screen.getByRole('combobox', { name: (value) => value.startsWith(label) }));
  await user.click(await screen.findByRole('option', { name }));
}
export function editBody(fetch: ReturnType<typeof mount>['fetch']): unknown {
  const call = fetch.mock.calls.find(([path]) => path.endsWith('/draft'));
  return call ? body(call[1]) : undefined;
}
export function detailWith(...items: PriceLine[]): Response {
  return Response.json({ ...DETAIL, items });
}
