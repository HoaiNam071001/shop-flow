import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, it, expect, vi } from 'vitest';

import { t } from '@/i18n';

import { Catalog } from './Catalog';
import { groups } from './data';
import { catalogApi } from './testing/api-fetch';

const id = '0198a000-0000-7000-8000-0000000000c1';
const other = '0198a000-0000-7000-8000-0000000000c2';
const page = (items: unknown[]) => ({ items, nextCursor: null });
const group = { key: 'size', name: 'Size', values: [{ key: 's', label: 'Small' }] };
function mount(respond: (url: string, init: RequestInit) => Response, manage = true) {
  const request = vi.fn(catalogApi(respond));
  vi.stubGlobal('fetch', request);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Catalog token="token" userId={id} manage={manage} />
    </QueryClientProvider>,
  );
  return request;
}
afterEach(() => {
  vi.unstubAllGlobals();
});
it('blocks direct access without permission', () => {
  const request = mount(() => Response.error(), false);
  expect(screen.getByText(t('denied'))).toBeVisible();
  expect(request).not.toHaveBeenCalled();
});
it('loads empty option groups', async () => {
  mount(() => Response.json(page([])));
  expect(screen.getByText(t('loading'))).toBeVisible();
  expect(await screen.findByText(t('noRecords'))).toBeVisible();
});
it('reports a failed read on option groups', async () => {
  mount(() => new Response(null, { status: 500 }));
  expect(await screen.findByRole('alert')).toHaveTextContent(t('failed'));
});
it('creates an option group with its first value', async () => {
  const user = userEvent.setup();
  const request = mount((_, init) =>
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
