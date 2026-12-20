import { DEFAULT_ORDER_FLOW, type OrderFlow } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { Serve } from '@/features/pos/Serve';
import { posApi } from '@/features/pos/api-fetch.test-helper';
import {
  branch,
  branchId,
  order,
  other,
  page,
  path,
  table,
} from '@/features/pos/pos-fixtures.test-helper';
import { t } from '@/i18n';
import { BRANCHES_PATH } from '@/lib/branches';

type Respond = (url: string, init: RequestInit) => Response;
const access = { token: 'test', userId: other };

function mount(respond: Respond, orderFlow?: OrderFlow) {
  const request = vi.fn(respond);
  vi.stubGlobal('fetch', posApi(request));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (orderFlow) {
    client.setQueryData([BRANCHES_PATH, access.userId], [{ ...branch, orderFlow }]);
  }
  render(
    <QueryClientProvider client={client}>
      <Serve branchId={branchId} access={access} />
    </QueryClientProvider>,
  );
  return request;
}

const queueStatus = (url: string) => new URLSearchParams(url.split('?')[1]).get('status');
const readyPage = (url: string) =>
  Response.json(page(queueStatus(url) === 'ready' ? [{ ...order, status: 'ready' }] : []));

afterEach(() => {
  vi.unstubAllGlobals();
});

it('hides the queue and the serve action when the branch has disabled serving', async () => {
  const request = mount(() => new Response(null, { status: 500 }), { optionalSteps: [] });
  expect(await screen.findByText(t('serveDisabled'))).toBeVisible();
  expect(screen.queryByRole('button', { name: t('served') })).not.toBeInTheDocument();
  expect(request).not.toHaveBeenCalled();
});

it('refreshes the branch and queue after a disabled-step conflict without replaying the write', async () => {
  let stepDisabled = false;
  const request = mount((url, init) => {
    if (url === path + '/status' && init.method === 'POST') {
      stepDisabled = true;
      return Response.json(
        { error: { code: 'ORDER_STEP_DISABLED', message: 'changed' } },
        { status: 409 },
      );
    }
    if (url.startsWith('branches?')) {
      const orderFlow: OrderFlow = stepDisabled ? { optionalSteps: [] } : DEFAULT_ORDER_FLOW;
      return Response.json(page([{ ...branch, orderFlow }]));
    }
    return url.startsWith('orders?') ? readyPage(url) : Response.json(page([table]));
  });
  await userEvent.click(await screen.findByRole('button', { name: t('served') }));
  expect(await screen.findByText(t('serveDisabled'))).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent(t('changed'));
  const urls = request.mock.calls.map(([url]) => url);
  expect(urls.filter((url) => url.startsWith('branches?'))).toHaveLength(2);
  expect(urls.filter((url) => queueStatus(url) === 'ready')).toHaveLength(2);
  expect(urls.filter((url) => url === path + '/status')).toHaveLength(1);
});

it('keeps the default serving actions available when the branch request fails', async () => {
  mount((url) => {
    if (url.startsWith('branches?')) {
      return new Response(null, { status: 500 });
    }
    return url.startsWith('orders?') ? readyPage(url) : Response.json(page([table]));
  });
  expect(await screen.findByRole('button', { name: t('served') })).toBeEnabled();
});

it('keeps orders from a formerly enabled kitchen step actionable', async () => {
  mount((url) => {
    if (url.startsWith('branches?')) {
      return Response.json(page([{ ...branch, orderFlow: { optionalSteps: ['served'] } }]));
    }
    if (url.startsWith('orders?')) {
      const items = queueStatus(url) === 'in_progress' ? [{ ...order, status: 'in_progress' }] : [];
      return Response.json(page(items));
    }
    return Response.json(page([table]));
  });
  expect(await screen.findByRole('button', { name: t('served') })).toBeEnabled();
});
