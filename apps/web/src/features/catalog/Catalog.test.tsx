import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, it, expect, vi } from 'vitest';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { Catalog } from './Catalog';
import { catalogApi } from './testing/api-fetch';
const id = '0198a000-0000-7000-8000-0000000000c1';
const type = { id, key: 'item', name: 'Item', behaviors: {}, isActive: true, attributes: [] };
const variant = { sku: 'A1', barcode: null, optionValues: {}, basePrice: 12000 };
const input = {
  name: 'Tea',
  productTypeId: id,
  categoryId: null,
  attributes: {},
  taxRateBps: 825,
  imageUrl: null,
  optionGroupIds: [],
  variants: [variant],
};
const product = {
  modifierGroupIds: [],
  ...input,
  id,
  status: 'draft',
  variants: [{ ...variant, id, isActive: true, sort: 0 }],
};
const page = (items: unknown[]) => ({ items, nextCursor: null });
const requested: string[] = [];
type Stubs = { modifiers?: unknown[]; categories?: () => Response };
function mount(
  route: string,
  manage = true,
  response: () => Response = () => Response.json(product),
  { modifiers = [], categories = () => Response.json([]) }: Stubs = {},
) {
  const bodies: unknown[] = [];
  vi.stubGlobal(
    'fetch',
    catalogApi((url: string, init: RequestInit) => {
      requested.push(url);
      if (typeof init.body === 'string') {
        bodies.push(JSON.parse(init.body));
      }
      if (url.endsWith('/catalog/modifier-groups')) {
        return Response.json(page(modifiers));
      }
      if (url.endsWith('/categories')) {
        return categories();
      }
      if (url.endsWith('/product-types')) {
        return Response.json(page([type]));
      }
      if (url.endsWith('/option-groups')) {
        return Response.json(page([]));
      }
      return response();
    }),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Catalog route={route} manage={manage} token="token" userId={id} />
    </QueryClientProvider>,
  );
  return bodies;
}
afterEach(() => {
  requested.length = 0;
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});
it('loads an empty list', async () => {
  mount(ROUTES.products, true, () => Response.json(page([])));
  expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
  expect(await screen.findByText(t('empty'))).toBeVisible();
});
it('shows a list failure', async () => {
  mount(ROUTES.products, true, () => new Response(null, { status: 500 }));
  expect(await screen.findByRole('alert')).toHaveTextContent(t('failed'));
});
it('hides write links without permission', async () => {
  mount(ROUTES.products, false, () => Response.json(page([product])));
  const main = screen.getByRole('heading', { level: 1, name: t('products') });
  expect(await screen.findByText(product.name)).toBeVisible();
  expect(main).toBeVisible();
  expect(screen.queryByRole('link', { name: t('create') })).toBeNull();
  expect(screen.queryByRole('link', { name: product.name })).toBeNull();
});
it('when only categories fail then the product list still shows with a warning', async () => {
  mount(ROUTES.products, true, () => Response.json(page([product])), {
    categories: () => new Response(null, { status: 500 }),
  });
  expect(await screen.findByText(product.name)).toBeVisible();
  expect(await screen.findByText(t('catalog.categoriesFailed'))).toBeVisible();
  expect(screen.queryByText(t('failed'))).toBeNull();
});
it('when the user can manage then the sidebar lists every catalog section', async () => {
  mount(ROUTES.products, true, () => Response.json(page([product])));
  const nav = screen.getByRole('navigation', { name: t('catalog.nav') });
  expect(await screen.findByText(product.name)).toBeVisible();
  for (const key of ['products', 'category', 'groups', 'modifierGroups', 'books'] as const) {
    expect(within(nav).getByRole('link', { name: t(key) })).toBeVisible();
  }
});
it('when the user cannot manage then the sidebar shows only products', async () => {
  mount(ROUTES.products, false, () => Response.json(page([product])));
  const nav = screen.getByRole('navigation', { name: t('catalog.nav') });
  expect(await screen.findByText(product.name)).toBeVisible();
  expect(within(nav).getAllByRole('link')).toHaveLength(1);
});
it('when a status filter is chosen in the sheet then the list is requested with it', async () => {
  const user = userEvent.setup();
  mount(ROUTES.products, true, () => Response.json(page([product])));
  await user.click(await screen.findByRole('button', { name: t('catalog.filters') }));
  const sheet = screen.getByRole('dialog', { name: t('catalog.filters') });
  await user.selectOptions(within(sheet).getByLabelText(t('status')), 'active');
  await waitFor(() => {
    expect(requested.some((url) => url.includes('status=active'))).toBe(true);
  });
  expect(
    screen.getByRole('button', { name: t('catalog.filtersCount').replace('{count}', '1') }),
  ).toBeInTheDocument();
});
it.each([ROUTES.create, ROUTES.edit(id), ROUTES.products])(
  'when on %s then Products is the current section',
  (route) => {
    mount(route, true, () => Response.json(page([])));
    const nav = screen.getByRole('navigation', { name: t('catalog.nav') });
    expect(within(nav).getByRole('link', { name: t('products') })).toHaveAttribute(
      'aria-current',
      'page',
    );
  },
);
it('when on categories then Categories is the current section', () => {
  mount(ROUTES.categories, true);
  const nav = screen.getByRole('navigation', { name: t('catalog.nav') });
  expect(within(nav).getByRole('link', { name: t('category') })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(within(nav).getByRole('link', { name: t('products') })).not.toHaveAttribute(
    'aria-current',
  );
});
it('blocks direct edit links', () => {
  mount(ROUTES.edit(id), false);
  expect(screen.getByRole('alert')).toHaveTextContent(t('denied'));
  expect(screen.getByRole('navigation', { name: t('catalog.nav') })).toBeVisible();
});
async function create() {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(t('name')), input.name);
  const tax = screen.getByLabelText(t('tax'));
  await user.clear(tax);
  await user.type(tax, '8.25');
  await user.type(screen.getByLabelText(t('sku')), variant.sku);
  await user.type(screen.getByLabelText(t('price')), String(variant.basePrice));
  await user.click(screen.getByText(t('save')));
}
it('creates a draft with integer money and basis points', async () => {
  const bodies = mount(ROUTES.create);
  await create();
  await waitFor(() => {
    expect(bodies).toEqual([input]);
  });
  await waitFor(() => {
    expect(window.location.hash).toBe(ROUTES.products);
  });
});
it('shows a duplicate SKU conflict in the variant fields', async () => {
  mount(ROUTES.create, true, () =>
    Response.json({ error: { code: 'CONFLICT', message: 'duplicate' } }, { status: 409 }),
  );
  await create();
  expect(await screen.findByRole('alert')).toHaveTextContent(t('duplicate'));
});
it('limits draft transitions and patches only editable product fields', async () => {
  const user = userEvent.setup();
  const bodies = mount(ROUTES.edit(id));
  const status = await screen.findByLabelText(t('status'));
  expect(screen.queryByRole('option', { name: t('discontinued') })).toBeNull();
  await user.selectOptions(status, 'active');
  await user.click(screen.getByText(t('save')));
  await waitFor(() => {
    expect(bodies).toEqual([
      { name: input.name, attributes: {}, status: 'active', categoryId: null, taxRateBps: 825 },
    ]);
  });
});
it('edits variant price and availability without sending the immutable SKU', async () => {
  const user = userEvent.setup();
  let saved = false;
  const bodies = mount(ROUTES.edit(id), true, () => {
    const body = saved ? product.variants[0] : product;
    saved = true;
    return Response.json(body);
  });
  const price = await screen.findByLabelText(t('price'));
  await user.clear(price);
  await user.type(price, '9000');
  await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByText(t('saveVariant')));
  await waitFor(() => {
    expect(bodies).toEqual([{ barcode: null, basePrice: 9000, isActive: false }]);
  });
});
it('saves modifier groups in selection order', async () => {
  const user = userEvent.setup();
  const second = '0198a000-0000-7000-8000-0000000000c2';
  const group = {
    id,
    name: 'Sauces',
    isActive: true,
    minSelect: 0,
    maxSelect: 1,
    sort: 0,
    modifiers: [],
  };
  const bodies = mount(ROUTES.edit(id), true, () => Response.json(product), {
    modifiers: [group, { ...group, id: second, name: 'Extras' }],
  });
  await user.click(await screen.findByLabelText('Extras'));
  await user.click(screen.getByLabelText(group.name));
  await user.click(screen.getByText(t('saveChanges')));
  expect(await screen.findByText(t('saved'))).toBeVisible();
  expect(bodies).toEqual([{ modifierGroupIds: [second, id] }]);
});
