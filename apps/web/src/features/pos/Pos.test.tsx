import { type OrderFlow } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, it, expect, vi } from 'vitest';
import { z } from 'zod';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { Pos } from './Pos';
import { posApi } from './api-fetch.test-helper';
import {
  branch,
  branchId,
  id,
  item,
  order,
  other,
  page,
  path,
  table,
} from './pos-fixtures.test-helper';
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
const resources: Record<string, unknown> = {
  ['branches/' + branchId + '/tables']: page([
    table,
    { ...table, id: other, code: 'A02', openOrderId: id, openOrderIds: [id] },
  ]),
  orders: page([]),
  'catalog/products': page([product]),
  'catalog/categories': [],
  'catalog/modifier-groups': page([group]),
  'catalog/option-groups': page([]),
  ['catalog/variants/' + id + '/price']: { price: 100, priceBookId: null },
};
function writeMock(conflict: boolean) {
  return vi.fn((url: string, init: RequestInit) => {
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
}
function queuePage(url: string, status: string, writes: number) {
  const params = new URLSearchParams(url.split('?')[1]);
  const matches = params.get('branchId') === branchId && params.get('status') === status && !writes;
  return Response.json(
    page(matches ? [{ ...order, status, items: [{ ...item, status: 'sent', batch: 1 }] }] : []),
  );
}
function mount(route = ROUTES.order(id), conflict = false, status = '', orderFlow?: OrderFlow) {
  let reads = 0;
  const writes = writeMock(conflict);
  vi.stubGlobal(
    'fetch',
    posApi((url, init) => {
      if (init.method !== 'GET') {
        return writes(url, init);
      }
      if (url.startsWith('orders?')) {
        return queuePage(url, status, writes.mock.calls.length);
      }
      if (url.startsWith('branches?')) {
        return Response.json(page([{ ...branch, orderFlow }]));
      }
      if (url.includes('/tables') && writes.mock.calls.length) {
        return Response.json(page([{ ...table, openOrderId: other, openOrderIds: [other] }]));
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

const counterFlow: OrderFlow = { optionalSteps: ['served'] };
it.each([
  { status: 'ready', flow: undefined },
  { status: 'confirmed', flow: counterFlow },
])('serves a $status order by version and refreshes the queue', async ({ status, flow }) => {
  const { user, writes } = mount(ROUTES.serve, false, status, flow);
  expect(await screen.findByText(table.code)).toBeInTheDocument();
  expect(screen.getByText(/Kem/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: t('serve') })).toHaveAttribute('aria-current', 'page');
  await user.click(screen.getByRole('button', { name: t('served') }));
  expect(await screen.findByText(t('noWaiting'))).toBeInTheDocument();
  expect(writes.mock.calls[0]?.[0]).toBe(path + '/status');
  expect(writes.mock.calls[0]?.[1].method).toBe('POST');
  expect(JSON.parse(z.string().parse(writes.mock.calls[0]?.[1].body))).toEqual({
    version: order.version,
    status: 'served',
  });
});
it.each(['confirmed', 'in_progress'])('keeps %s read-only', async (status) => {
  mount(ROUTES.serve, false, status);
  await screen.findByText(order.code);
  expect(screen.queryByRole('button', { name: t('served') })).toBeNull();
});
it('refreshes after a stale serve', async () => {
  const { user } = mount(ROUTES.serve, true, 'ready');
  await user.click(await screen.findByRole('button', { name: t('served') }));
  await screen.findByText(t('changed'));
  expect(await screen.findByText(t('noWaiting'))).toBeInTheDocument();
});
it('shows an empty queue', async () => {
  mount(ROUTES.serve);
  expect(await screen.findByText(t('noWaiting'))).toBeInTheDocument();
});
it('shows the disabled message for a branch without a serving step', async () => {
  const { writes } = mount(ROUTES.serve, false, 'ready', { optionalSteps: [] });
  expect(await screen.findByText(t('serveDisabled'))).toBeVisible();
  expect(screen.queryByRole('button', { name: t('served') })).not.toBeInTheDocument();
  expect(writes).not.toHaveBeenCalled();
});
it('switches sales panels on phones', async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  const { user } = mount();
  await screen.findByRole('button', { name: /Trà/ });
  expect(screen.queryByText(/Kem/)).toBeNull();
  await user.click(screen.getByText(t('cartCount').replace('{count}', '1')));
  await screen.findByText(/Kem/);
  expect(screen.queryByRole('button', { name: /Trà/ })).toBeNull();
  await user.click(screen.getByText(t('salesMenu')));
  await screen.findByRole('button', { name: /Trà/ });
});
