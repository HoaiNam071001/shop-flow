import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, it, expect, vi } from 'vitest';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { Catalog } from './Catalog';
import { categories, groups } from './data';
import { books } from './prices';
import { catalogApi } from './testing/api-fetch';

const id = '0198a000-0000-7000-8000-0000000000c1';
const other = '0198a000-0000-7000-8000-0000000000c2';
const page = (items: unknown[]) => ({ items, nextCursor: null });
const book = {
  id,
  name: 'Standard',
  branchId: null,
  validFrom: null,
  validTo: null,
  priority: 0,
  isActive: true,
};
const category = { id, name: 'Tea', parentId: null, sort: 0, isActive: true };
const group = { key: 'size', name: 'Size', values: [{ key: 's', label: 'Small' }] };
function mount(
  route: string,
  respond: (url: string, init: RequestInit) => Response,
  manage = true,
) {
  const request = vi.fn(catalogApi(respond));
  vi.stubGlobal('fetch', request);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Catalog route={route} token="token" userId={id} manage={manage} branchIds={[other]} />
    </QueryClientProvider>,
  );
  return request;
}
afterEach(() => {
  vi.unstubAllGlobals();
});
const routes = [ROUTES.categories, ROUTES.optionGroups, ROUTES.modifierGroups, ROUTES.priceBooks];
it.each(routes)('blocks direct access to %s without permission', (route) => {
  const request = mount(route, () => Response.error(), false);
  expect(screen.getByText(t('denied'))).toBeVisible();
  expect(request).not.toHaveBeenCalled();
});
it.each(routes)('loads an empty %s', async (route) => {
  mount(route, () => Response.json(route === ROUTES.categories ? [] : page([])));
  expect(screen.getByText(t('loading'))).toBeVisible();
  expect(await screen.findByText(t('noRecords'))).toBeVisible();
});
it.each(routes)('reports a failed read on %s', async (route) => {
  mount(route, () => new Response(null, { status: 500 }));
  expect(await screen.findByRole('alert')).toHaveTextContent(t('failed'));
});
it('orders children under parents and deactivates a category', async () => {
  const user = userEvent.setup();
  const child = { ...category, id: other, parentId: id, name: 'Green' };
  const request = mount(ROUTES.categories, (_, init) =>
    Response.json(init.method === 'PATCH' ? { ...child, isActive: false } : [child, category]),
  );
  const parent = await screen.findByRole('button', { name: category.name });
  const button = screen.getByRole('button', { name: child.name });
  expect(parent.compareDocumentPosition(button)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  await user.click(button);
  await user.click(screen.getByLabelText(t('enabled')));
  await user.click(screen.getByText(t('saveChanges')));
  expect(await screen.findByText(t('saved'))).toBeVisible();
  expect(request).toHaveBeenCalledWith(
    expect.stringContaining(categories + '/' + other),
    expect.objectContaining({
      method: 'PATCH',
      body: JSON.stringify({ isActive: false, name: child.name, parentId: id }),
    }),
  );
});
it('surfaces a category conflict', async () => {
  const user = userEvent.setup();
  mount(ROUTES.categories, (_, init) =>
    init.method === 'POST' ? new Response(null, { status: 409 }) : Response.json([]),
  );
  await user.type(await screen.findByLabelText(t('recordName')), category.name);
  await user.click(screen.getByText(t('newCategory')));
  expect(await screen.findByRole('alert')).toHaveTextContent(t('categoryConflict'));
});
it('creates an option group with its first value', async () => {
  const user = userEvent.setup();
  const request = mount(ROUTES.optionGroups, (_, init) =>
    Response.json(
      init.method === 'POST'
        ? {
            ...group,
            id,
            sort: 0,
            values: [{ key: 's', label: 'Small', id: other, sort: 0, deprecated: false }],
          }
        : page([]),
    ),
  );
  await user.type(await screen.findByLabelText(t('groupKey')), group.key);
  await user.type(screen.getByLabelText(t('recordName')), group.name);
  await user.type(screen.getByLabelText(t('valueKey')), 's');
  await user.type(screen.getByLabelText(t('valueName')), 'Small');
  await user.click(screen.getByText(t('newGroup')));
  expect(await screen.findByText(t('saved'))).toBeVisible();
  expect(request).toHaveBeenCalledWith(
    expect.stringContaining(groups),
    expect.objectContaining({ method: 'POST', body: JSON.stringify(group) }),
  );
});
it('creates a branch book with Vietnam validity', async () => {
  const user = userEvent.setup();
  const request = mount(ROUTES.priceBooks, (_, init) =>
    Response.json(init.method === 'POST' ? book : page([])),
  );
  await user.type(await screen.findByLabelText(t('recordName')), book.name);
  await user.selectOptions(screen.getByLabelText(t('branch')), other);
  await user.type(screen.getByLabelText(t('starts')), '2026-12-17T08:00');
  await user.click(screen.getByText(t('newBook')));
  expect(await screen.findByText(t('saved'))).toBeVisible();
  const body = request.mock.calls.find(([, init]) => init.method === 'POST')?.[1].body;
  expect(typeof body === 'string' ? JSON.parse(body) : null).toMatchObject({
    branchId: other,
    validFrom: '2026-12-17T08:00:00+07:00',
  });
});
it('pages items, puts integer prices in an array and deletes by variant', async () => {
  const user = userEvent.setup();
  const request = mount(ROUTES.priceBooks, (url, init) => {
    if (init.method !== 'GET') {
      return new Response(null, { status: 204 });
    }
    if (url.endsWith(books)) {
      return Response.json(page([book]));
    }
    if (url.includes('?cursor=' + id)) {
      return Response.json({ ...book, ...page([{ variantId: other, price: 1000 }]) });
    }
    return Response.json({ ...book, items: [{ variantId: id, price: 500 }], nextCursor: id });
  });
  await user.click(await screen.findByText(t('editEntry')));
  await user.click(await screen.findByText(t('more')));
  await waitFor(() => {
    expect(screen.getAllByText(t('removePrice'))).toHaveLength(2);
  });
  await user.type(screen.getByLabelText(t('variantId')), id);
  await user.type(screen.getByLabelText(t('price')), '12000');
  await user.click(screen.getByText(t('putPrice')));
  expect(await screen.findByText(t('saved'))).toBeVisible();
  const path = books + '/' + id + '/items';
  expect(request).toHaveBeenCalledWith(
    expect.stringContaining(path),
    expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify([{ variantId: id, price: 12000 }]),
    }),
  );
  await user.click(screen.getAllByText(t('removePrice'))[1] ?? screen.getByText(t('removePrice')));
  await waitFor(() => {
    expect(request).toHaveBeenCalledWith(
      expect.stringContaining(path + '/' + other),
      expect.objectContaining({ method: 'DELETE' }),
    );
  });
});
const extras = {
  id,
  name: 'Extras',
  minSelect: 0,
  maxSelect: 2,
  sort: 0,
  isActive: true,
  modifiers: [],
};
it('adds a priced modifier', async () => {
  const user = userEvent.setup();
  const item = { name: 'Cream', priceDelta: 5000, isActive: true };
  const request = mount(ROUTES.modifierGroups, (_, init) =>
    Response.json(init.method === 'POST' ? { ...item, id: other, sort: 0 } : page([extras])),
  );
  await user.type(await screen.findByLabelText(t('modifierName')), item.name);
  const price = screen.getByLabelText(t('priceDelta'));
  await user.clear(price);
  await user.type(price, String(item.priceDelta));
  await user.click(screen.getByText(t('newModifier')));
  expect(await screen.findByText(t('saved'))).toBeVisible();
  expect(request).toHaveBeenCalledWith(
    expect.stringContaining('/modifier-groups/' + id + '/modifiers'),
    expect.objectContaining({ method: 'POST' }),
  );
  const body = request.mock.calls.find(([, init]) => init.method === 'POST')?.[1].body;
  expect(typeof body === 'string' ? JSON.parse(body) : null).toEqual(item);
});
it('reports a failed modifier group save', async () => {
  const user = userEvent.setup();
  mount(ROUTES.modifierGroups, (_, init) =>
    init.method === 'POST' ? new Response(null, { status: 500 }) : Response.json(page([])),
  );
  await user.type(await screen.findByLabelText(t('recordName')), extras.name);
  await user.click(screen.getByText(t('newModifierGroup')));
  expect(await screen.findByRole('alert')).toHaveTextContent(t('saveFailed'));
});
it('creates a modifier group with selection limits', async () => {
  const user = userEvent.setup();
  const request = mount(ROUTES.modifierGroups, (_, init) =>
    Response.json(init.method === 'POST' ? extras : page([])),
  );
  await user.type(await screen.findByLabelText(t('recordName')), extras.name);
  const max = screen.getByLabelText(t('maxSelect'));
  await user.clear(max);
  await user.type(max, String(extras.maxSelect));
  await user.click(screen.getByText(t('newModifierGroup')));
  expect(await screen.findByText(t('saved'))).toBeVisible();
  const body = request.mock.calls.find(([, init]) => init.method === 'POST')?.[1].body;
  expect(typeof body === 'string' ? JSON.parse(body) : null).toMatchObject({
    name: extras.name,
    maxSelect: extras.maxSelect,
    minSelect: 0,
    modifiers: [],
  });
});
