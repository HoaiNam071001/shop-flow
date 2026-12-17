import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, it, expect, vi } from 'vitest';
import { z } from 'zod';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { Pos } from './Pos';
import { posApi } from './api-fetch.test-helper';
const id = crypto.randomUUID();
const other = crypto.randomUUID();
const branchId = crypto.randomUUID();
const table = {
  id,
  branchId,
  zone: 'A',
  code: 'A01',
  seats: null,
  sort: 0,
  isActive: true,
  openOrderId: null,
};
const item = {
  id,
  variantId: id,
  name: 'Kem',
  sku: 'K',
  quantity: 1,
  unitPrice: 100,
  modifiers: [],
  lineTotal: 100,
  taxRateBps: 0,
  taxAmount: 0,
  note: null,
  status: 'pending',
  batch: null,
};
const order = {
  id,
  branchId,
  code: 'D01',
  channel: 'dine_in',
  tableId: id,
  note: null,
  guestCount: null,
  status: 'draft',
  version: 1,
  pricesIncludeTax: true,
  subtotal: 100,
  total: 100,
  taxTotal: 0,
  createdAt: new Date().toISOString(),
  items: [item],
};
const variant = {
  id,
  sku: 'S',
  barcode: null,
  optionValues: {},
  basePrice: 90,
  isActive: true,
  sort: 0,
};
const product = {
  id,
  categoryId: null,
  productTypeId: id,
  name: 'Trà',
  status: 'active',
  taxRateBps: 0,
  attributes: {},
  imageUrl: null,
  optionGroupIds: [],
  modifierGroupIds: [id],
  variants: [variant],
};
const modifier = { id, name: 'Sữa', priceDelta: 20, isActive: true, sort: 0 };
const group = {
  id,
  name: 'Topping',
  sort: 0,
  isActive: true,
  minSelect: 1,
  maxSelect: 1,
  modifiers: [modifier, { ...modifier, id: other, name: 'Đá' }],
};
const page = (items: unknown[]) => ({ items, nextCursor: null });
const path = 'orders/' + id;
const resources: Record<string, unknown> = {
  branches: page([
    {
      id: branchId,
      code: 'HN01',
      name: 'Hà Nội',
      timezone: 'Asia/Ho_Chi_Minh',
      pricesIncludeTax: true,
    },
  ]),
  ['branches/' + branchId + '/tables']: page([
    table,
    { ...table, id: other, code: 'A02', openOrderId: id },
  ]),
  orders: page([]),
  'catalog/products': page([product]),
  'catalog/categories': [],
  'catalog/modifier-groups': page([group]),
  'catalog/option-groups': page([]),
  ['catalog/variants/' + id + '/price']: { price: 100, priceBookId: null },
};
function mount(route = ROUTES.order(id), conflict = false) {
  let reads = 0;
  const writes = vi.fn((url: string, init: RequestInit) => {
    if (conflict) {
      return Response.json(
        {
          error: {
            code: url === 'orders' ? 'CONFLICT' : 'ORDER_VERSION_CONFLICT',
            message: 'changed',
          },
        },
        { status: 409 },
      );
    }
    return Response.json(
      {
        ...order,
        version: 2,
        status: url.endsWith('/send') ? 'confirmed' : 'draft',
        items: init.method === 'PATCH' ? [{ ...item, quantity: 2 }] : [],
      },
      { status: init.method === 'POST' ? 201 : 200 },
    );
  });
  vi.stubGlobal(
    'fetch',
    posApi((url, init) => {
      if (init.method !== 'GET') {
        return writes(url, init);
      }
      if (url.includes('/tables') && writes.mock.calls.length) {
        return Response.json(page([{ ...table, openOrderId: other }]));
      }
      if (url === path) {
        reads += 1;
        return Response.json({ ...order, version: reads, code: 'D0' + String(reads) });
      }
      return Response.json(resources[url.split('?')[0] ?? ''] ?? null);
    }),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Pos route={route} userId={other} token="test" />
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), writes };
}
afterEach(() => {
  vi.unstubAllGlobals();
  window.location.hash = '';
});
it('shows both states and creates a dine-in order', async () => {
  const { user, writes } = mount(ROUTES.pos);
  await screen.findByText(t('busy'));
  await user.click(screen.getByText(t('free')));
  await waitFor(() => {
    expect(window.location.hash).toBe(ROUTES.order(id));
  });
  expect(writes.mock.calls[0]?.[0]).toBe('orders');
  const request: unknown = JSON.parse(z.string().parse(writes.mock.calls[0]?.[1].body));
  expect(z.object({ clientId: z.string().uuid() }).safeParse(request).success).toBe(true);
  expect(JSON.parse(z.string().parse(writes.mock.calls[0]?.[1].body))).toMatchObject({
    branchId,
    channel: 'dine_in',
    tableId: id,
  });
});
it('enforces selection bounds and posts modifier IDs', async () => {
  const { user, writes } = mount();
  const tile = await screen.findByRole('button', { name: /Trà/ });
  await waitFor(() => expect(tile).toBeEnabled());
  await user.click(tile);
  const dialog = within(screen.getByRole('dialog'));
  const add = dialog.getByRole('button', { name: /Thêm món/ });
  expect(add).toBeDisabled();
  await user.click(dialog.getByRole('checkbox', { name: /Sữa/ }));
  expect(dialog.getByRole('checkbox', { name: /Đá/ })).toBeDisabled();
  await user.type(dialog.getByLabelText(t('note')), 'Ấm');
  await user.click(add);
  await waitFor(() => {
    expect(writes).toHaveBeenCalledOnce();
  });
  expect(writes.mock.calls[0]?.[0]).toBe(path + '/items');
  expect(JSON.parse(z.string().parse(writes.mock.calls[0]?.[1].body))).toEqual({
    version: 1,
    variantId: id,
    modifierIds: [id],
    note: 'Ấm',
    quantity: 1,
  });
});
it('sends pending items once', async () => {
  const { user, writes } = mount();
  await user.click(await screen.findByText(t('send')));
  await waitFor(() => expect(screen.getByText(t('send'))).toBeDisabled());
  expect(writes).toHaveBeenCalledWith(
    path + '/send',
    expect.objectContaining({ method: 'POST', body: JSON.stringify({ version: 1 }) }),
  );
});
it('reloads on conflict without replay', async () => {
  const { user, writes } = mount(ROUTES.order(id), true);
  await user.click(await screen.findByText(t('send')));
  await screen.findByText(t('changed'));
  await screen.findByText(/D02/);
  expect(writes).toHaveBeenCalledOnce();
});
it('requires a nonblank cancellation reason', async () => {
  const { user, writes } = mount();
  await user.click(await screen.findByText(t('cancelOrder')));
  const dialog = within(screen.getByRole('dialog'));
  await user.click(dialog.getByText(t('cancelOrder')));
  await dialog.findByText(t('invalid'));
  expect(writes).not.toHaveBeenCalled();
  await user.type(dialog.getByLabelText(t('reason')), 'Nhầm bàn');
  await user.click(dialog.getByText(t('cancelOrder')));
  await waitFor(() => {
    expect(writes).toHaveBeenCalledWith(
      path + '/cancel',
      expect.objectContaining({ body: JSON.stringify({ version: 1, reason: 'Nhầm bàn' }) }),
    );
  });
});
it('opens the winner after a table conflict', async () => {
  const { user, writes } = mount(ROUTES.pos, true);
  await user.click(await screen.findByText(t('free')));
  await waitFor(() => {
    expect(window.location.hash).toBe(ROUTES.order(other));
  });
  expect(writes).toHaveBeenCalledOnce();
});
it('uses the returned version when removing an edited item', async () => {
  const { user, writes } = mount();
  await user.click(await screen.findByLabelText(t('plus')));
  await screen.findByText(/2 × Kem/);
  expect(writes).toHaveBeenCalledWith(
    path + '/items/' + id,
    expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ version: 1, quantity: 2 }) }),
  );
  await user.click(screen.getByText(t('remove')));
  await waitFor(() => {
    expect(writes).toHaveBeenCalledWith(
      path + '/items/' + id + '?version=2',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });
});
