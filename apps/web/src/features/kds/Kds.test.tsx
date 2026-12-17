import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, fireEvent, waitFor, act } from '@testing-library/react';
import { vi, it, expect, afterEach } from 'vitest';

import { t } from '@/i18n';

import { Kds } from './Kds';
const branchId = crypto.randomUUID(),
  orderId = crypto.randomUUID();
const branch = {
  id: branchId,
  name: 'HN',
  code: 'HN',
  timezone: 'Asia/Ho_Chi_Minh',
  pricesIncludeTax: true,
};
const page = (items: unknown[]) => Response.json({ items, nextCursor: null });
const sentAt = new Date().toISOString();
const items = ['sent', 'preparing', 'ready'].map((status) => ({
  id: crypto.randomUUID(),
  status,
  name: status,
  quantity: 1,
  modifiers: [],
  note: null,
  sentAt,
  readyAt: null,
  stationId: null,
}));
const ticket = {
  orderId,
  orderCode: 'A01',
  channel: 'takeaway',
  tableId: null,
  tableCode: null,
  orderNote: null,
  batch: 1,
  sentAt,
  items,
};
function mount(admin = false) {
  const queue = vi.fn(() => Response.json({ tickets: [ticket] }));
  const write = vi.fn((_url: string, _init: RequestInit) => new Response(null, { status: 409 }));
  let emit = () => {
    return;
  };
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    if (init.method === 'POST') {
      return write(url, init);
    }
    if (url.includes('/realtime/')) {
      return new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            emit = () => {
              controller.enqueue(
                new TextEncoder().encode(
                  'data: ' + JSON.stringify({ type: 'order.changed', branchId, orderId }) + '\n\n',
                ),
              );
            };
          },
        }),
      );
    }
    if (url.includes('/stations')) {
      return page([]);
    }
    if (url.includes('/categories')) {
      return Response.json([]);
    }
    if (url.includes('/queue')) {
      return queue();
    }
    return page([branch]);
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Kds admin={admin} access={{ token: 'test', userId: branchId }} />
    </QueryClientProvider>,
  );
  return {
    queue,
    write,
    notify: () => {
      emit();
    },
  };
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it('groups a mixed batch and refreshes a conflicting move', async () => {
  const { queue, write } = mount();
  for (const [stage, name] of [
    ['sent', 'sent'],
    ['preparing', 'preparing'],
    ['doneKitchen', 'ready'],
  ] as const) {
    const column = await screen.findByRole('region', { name: t(stage) });
    expect(within(column).getByRole('button', { name: new RegExp(name) })).toBeInTheDocument();
  }
  fireEvent.click(screen.getByRole('button', { name: /sent/ }));
  await screen.findByText(t('changed'));
  expect(queue).toHaveBeenCalledTimes(2);
  expect(write).toHaveBeenCalledWith(
    expect.stringContaining('/items/' + String(items[0]?.id) + '/status'),
    expect.objectContaining({ body: JSON.stringify({ from: 'sent', to: 'preparing' }) }),
  );
});
it('refreshes on branch stream data', async () => {
  const { queue, notify } = mount();
  await screen.findByRole('button', { name: /sent/ });
  notify();
  await waitFor(() => {
    expect(queue).toHaveBeenCalledTimes(2);
  });
});
it('updates waiting severity on clock ticks', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(Date.parse(sentAt));
  mount();
  const card = (await screen.findByRole('button', { name: /sent/ })).closest('article');
  expect(card).toHaveAttribute('data-wait', 'normal');
  for (const severity of ['warning', 'danger']) {
    act(() => {
      vi.advanceTimersByTime(600000);
    });
    expect(card).toHaveAttribute('data-wait', severity);
  }
});
it('rejects an empty station name', async () => {
  const { write } = mount(true);
  fireEvent.click(await screen.findByText(t('saveChanges')));
  await screen.findByText(t('invalid'));
  expect(write).not.toHaveBeenCalled();
});
