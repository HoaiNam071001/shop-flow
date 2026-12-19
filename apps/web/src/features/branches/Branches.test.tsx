import { type BranchDetail } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { t, tf } from '@/i18n';

import { BranchesScreen } from './BranchesScreen';

const hours = Array.from({ length: 7 }, () => ({ opens: '07:00', closes: '22:00' }));
const branch = (overrides: Partial<BranchDetail> = {}): BranchDetail => ({
  id: '0198b000-0000-7000-8000-000000000001',
  code: 'TT',
  name: 'CN Trung tâm',
  timezone: 'Asia/Ho_Chi_Minh',
  pricesIncludeTax: true,
  address: '12 Lê Lợi',
  businessDayCutoff: '04:00',
  openingHours: hours,
  isActive: true,
  codeLocked: true,
  ...overrides,
});

type Respond = (url: URL, init: RequestInit) => Response;

const conflict = (details: unknown): Response =>
  Response.json({ error: { code: 'CONFLICT', message: 'x', details } }, { status: 409 });

function mount(respond: Respond, canLifecycle = true) {
  const request = vi.fn((url: string, init: RequestInit) => respond(new URL(url), init));
  vi.stubGlobal('fetch', request);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const frame = (actions: ReactNode, content: ReactNode): ReactNode => (
    <>
      <header>{actions}</header>
      {content}
    </>
  );
  render(
    <QueryClientProvider client={client}>
      <BranchesScreen token="token" userId="u1" canLifecycle={canLifecycle} frame={frame} />
    </QueryClientProvider>,
  );
  return request;
}

const listOf = (rows: BranchDetail[]): Response => Response.json({ items: rows, nextCursor: null });

function bodyText(body: unknown): string {
  return typeof body === 'string' ? body : '';
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('A50 Chi nhánh', () => {
  it('when the list loads then it shows the branches, filtered by status on the server', async () => {
    const request = mount(() => listOf([branch()]));
    expect(await screen.findByRole('button', { name: 'CN Trung tâm' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(tf('branches.count', { count: 1 }));
    expect(request.mock.calls[0]?.[0]).toContain('status=active');
  });

  it('when the list fails then an alert offers a retry', async () => {
    mount(() => new Response(null, { status: 500 }));
    expect(await screen.findByText(t('branches.loadError'))).toBeVisible();
    expect(screen.getByRole('button', { name: t('error.retry') })).toBeVisible();
  });

  it('when a branch is edited then the change is sent and a toast confirms it', async () => {
    const request = mount((_url, init) =>
      init.method === 'PATCH' ? Response.json(branch({ name: 'CN Mới' })) : listOf([branch()]),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'CN Trung tâm' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByLabelText(t('branches.field.code'))).toHaveAttribute('readonly');
    const name = within(dialog).getByLabelText(t('branches.field.name'));
    await userEvent.clear(name);
    await userEvent.type(name, 'CN Mới');
    await userEvent.click(within(dialog).getByRole('button', { name: t('branches.save') }));
    expect(await screen.findByText(t('branches.saved'))).toBeVisible();
    const patch = request.mock.calls.find(([, init]) => init.method === 'PATCH');
    expect(JSON.parse(bodyText(patch?.[1].body))).toMatchObject({ name: 'CN Mới', code: 'TT' });
  });

  it('when a new code is already used then the field names the branch that uses it', async () => {
    mount((_url, init) =>
      init.method === 'POST'
        ? conflict({ reason: 'code_taken', branch: { code: 'Q7', name: 'CN Quận 7' } })
        : listOf([]),
    );
    await userEvent.click(await screen.findByRole('button', { name: t('branches.add') }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(t('branches.field.code')), 'q7');
    await userEvent.type(within(dialog).getByLabelText(t('branches.field.name')), 'CN Mới');
    await userEvent.click(within(dialog).getByRole('button', { name: t('branches.save') }));
    expect(
      await within(dialog).findByText(tf('branches.codeTaken', { code: 'Q7', name: 'CN Quận 7' })),
    ).toBeVisible();
  });

  it('when a branch with open orders is stopped then the dialog says what blocks it', async () => {
    mount((_url, init) =>
      init.method === 'POST'
        ? conflict({ reason: 'open_orders', openOrders: 3 })
        : listOf([branch()]),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'CN Trung tâm' }));
    await userEvent.click(screen.getByRole('button', { name: t('branches.deactivate') }));
    const confirm = screen.getByRole('dialog', {
      name: tf('branches.confirmTitle', { name: 'CN Trung tâm' }),
    });
    await userEvent.click(within(confirm).getByRole('button', { name: t('branches.deactivate') }));
    expect(await screen.findByText(tf('branches.openOrders', { count: 3 }))).toBeVisible();
  });

  it('when the caller manages one branch only then adding and stopping are hidden', async () => {
    mount(() => listOf([branch()]), false);
    await userEvent.click(await screen.findByRole('button', { name: 'CN Trung tâm' }));
    expect(screen.queryByRole('button', { name: t('branches.add') })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: t('branches.deactivate') }),
    ).not.toBeInTheDocument();
  });
});
