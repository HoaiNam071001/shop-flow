import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { it, expect, vi, afterEach } from 'vitest';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { Pos } from './Pos';
import { posApi } from './api-fetch.test-helper';
import { id, other, branchId, table, item, order, page, path } from './pos-fixtures.test-helper';

const source = { ...order, id: other, code: 'D02', version: 7, splitFromId: id };
const free = { ...table, id: crypto.randomUUID(), code: 'A02' };
const current = {
  ...order,
  items: [
    { ...item, quantity: 2 },
    { ...item, id: other, name: 'Trà' },
  ],
};
function mount(route = ROUTES.order(id), conflict = false) {
  const write = vi.fn((url: string, init: RequestInit) => {
    if (conflict) {
      return Response.json(
        { error: { code: 'ORDER_VERSION_CONFLICT', message: 'changed' } },
        { status: 409 },
      );
    }
    const next = { ...order, version: 2, tableId: url.endsWith('/transfer') ? free.id : id };
    return Response.json(url.endsWith('/split') ? { order: next, split: source } : next, {
      status: init.method === 'POST' ? 201 : 200,
    });
  });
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
      { ...table, openOrderIds: [id, other] },
      free,
      { ...free, id: other, isActive: false, code: 'A03' },
    ]),
    orders: page([
      order,
      source,
      { ...order, id: crypto.randomUUID(), status: 'paid', code: 'D03' },
    ]),
    [path]: current,
    'catalog/products': page([]),
    'catalog/categories': [],
    'catalog/modifier-groups': page([]),
    'catalog/option-groups': page([]),
  };
  vi.stubGlobal(
    'fetch',
    posApi((url, init) =>
      init.method === 'GET'
        ? Response.json(resources[url.split('?')[0] ?? ''] ?? null)
        : write(url, init),
    ),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Pos route={route} userId={other} token="test" />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  async function open(action: 'transfer' | 'merge' | 'split') {
    await user.click(await screen.findByText(t(action)));
    return within(screen.getByRole('dialog'));
  }
  return { user, open, write };
}
afterEach(() => {
  vi.unstubAllGlobals();
  window.location.hash = '';
});
it('offers only free active tables', async () => {
  const { user, open, write } = mount();
  const dialog = await open('transfer');
  const choice = await dialog.findByText('A02');
  expect(dialog.queryByText(/A01|A03/)).toBeNull();
  await user.click(choice);
  await waitFor(() => {
    expect(write).toHaveBeenCalledWith(
      path + '/transfer',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ version: 1, tableId: free.id }),
      }),
    );
  });
});
it('links to sibling bills and merges an open source into the current order', async () => {
  const { user, open, write } = mount();
  expect(await screen.findByRole('link', { name: /Bill 2.*D02/ })).toHaveAttribute(
    'href',
    ROUTES.order(other),
  );
  const dialog = await open('merge');
  const choice = await dialog.findByRole('button', { name: /A01.*D02/ });
  expect(dialog.queryByText(/D01|D03/)).toBeNull();
  await user.click(choice);
  await waitFor(() => {
    expect(write).toHaveBeenCalledWith(
      path + '/merge',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ version: 1, sourceOrderId: other, sourceVersion: 7 }),
      }),
    );
  });
});
it('closes stale merge choices even if the target version stays the same', async () => {
  const { user, open, write } = mount(ROUTES.order(id), true);
  const dialog = await open('merge');
  await user.click(await dialog.findByRole('button', { name: /D02/ }));
  await screen.findByText(t('changed'));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(write).toHaveBeenCalledOnce();
});
it('moves only positive quantities and opens the new bill', async () => {
  const { user, open, write } = mount();
  const dialog = await open('split');
  const confirm = dialog.getByText(t('confirmSplit'));
  expect(confirm).toBeDisabled();
  const buttons = dialog.getAllByLabelText(t('plus'));
  for (const button of buttons) {
    await user.click(button);
    await user.click(button);
  }
  expect(confirm).toBeDisabled();
  for (const button of dialog.getAllByLabelText(t('minus'))) {
    await user.click(button);
  }
  expect(confirm).toBeEnabled();
  await user.click(confirm);
  await waitFor(() => {
    expect(window.location.hash).toBe(ROUTES.order(other));
  });
  expect(write).toHaveBeenCalledWith(
    path + '/split',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ version: 1, items: [{ itemId: id, quantity: 1 }] }),
    }),
  );
});
it('shows the bill count and opens the first order', async () => {
  const { user, write } = mount(ROUTES.pos);
  await user.click(await screen.findByText('2 bill'));
  expect(window.location.hash).toBe(ROUTES.order(id));
  expect(write).not.toHaveBeenCalled();
});
