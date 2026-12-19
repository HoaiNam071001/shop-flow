import { type Role, type Staff } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { t, tf } from '@/i18n';

import { StaffScreen } from './StaffScreen';

const ME = '0198f000-0000-7000-8000-000000000001';
const CASHIER = '0198c000-0000-7000-8000-000000000002';
const BRANCH = '0198b000-0000-7000-8000-000000000001';

const staff = (overrides: Partial<Staff> = {}): Staff => ({
  id: '0198f000-0000-7000-8000-000000000002',
  name: 'Trần Văn Minh',
  email: 'minh@example.com',
  status: 'active',
  grants: [{ roleId: CASHIER, roleName: 'Thu ngân', branchId: BRANCH, branchName: 'CN Trung tâm' }],
  ...overrides,
});

const role: Role = {
  id: CASHIER,
  key: 'cashier',
  name: 'Thu ngân',
  isSystem: true,
  userCount: 1,
  permissions: [],
  inherits: [],
};
const branch = {
  id: BRANCH,
  code: 'TT',
  name: 'CN Trung tâm',
  timezone: 'Asia/Ho_Chi_Minh',
  pricesIncludeTax: true,
};

type Respond = (url: URL, init: RequestInit) => Response;

const page = (items: unknown[]): Response => Response.json({ items, nextCursor: null });

function mount(rows: Staff[], onWrite: Respond = () => Response.json(staff())) {
  const request = vi.fn((url: string, init: RequestInit) => {
    const parsed = new URL(url, 'http://localhost');
    if (init.method !== undefined && init.method !== 'GET') {
      return onWrite(parsed, init);
    }
    if (parsed.pathname.endsWith('/roles')) {
      return page([role]);
    }
    return parsed.pathname.endsWith('/branches') ? page([branch]) : page(rows);
  });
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
      <StaffScreen token="token" userId={ME} frame={frame} />
    </QueryClientProvider>,
  );
  return request;
}

const conflict = (details: unknown): Response =>
  Response.json({ error: { code: 'CONFLICT', message: 'x', details } }, { status: 409 });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('A40 Nhân viên', () => {
  it('when the list loads then each account shows its roles with scope, and active filter is sent', async () => {
    const request = mount([staff(), staff({ id: ME, name: 'Lan', grants: [] })]);
    expect(await screen.findByRole('button', { name: 'Trần Văn Minh' })).toBeVisible();
    expect(screen.getByText('Thu ngân · CN Trung tâm')).toBeVisible();
    expect(screen.getByText(t('staff.noRole'))).toBeVisible();
    expect(screen.getByText(t('staff.you'))).toBeVisible();
    expect(request.mock.calls[0]?.[0]).toContain('status=active');
  });

  it('when the list fails then an alert offers a retry', async () => {
    vi.stubGlobal('fetch', () => new Response(null, { status: 500 }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <StaffScreen
          token="t"
          userId={ME}
          frame={(a, c) => (
            <>
              {a}
              {c}
            </>
          )}
        />
      </QueryClientProvider>,
    );
    expect(await screen.findByText(t('staff.loadError'))).toBeVisible();
  });

  it('when the email is already used then the field names the other account', async () => {
    mount([], () => conflict({ reason: 'email_taken', staff: { name: 'Trần Văn Minh' } }));
    await userEvent.click(await screen.findByRole('button', { name: t('staff.add') }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(t('staff.field.name')), 'An');
    await userEvent.type(within(dialog).getByLabelText(t('staff.field.email')), 'minh@example.com');
    await userEvent.type(
      within(dialog).getByLabelText(t('staff.field.password')),
      'a-long-enough-password',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: t('staff.save') }));
    expect(
      await within(dialog).findByText(tf('staff.emailTaken', { name: 'Trần Văn Minh' })),
    ).toBeVisible();
  });

  it('when the password is too short then the dialog refuses to submit', async () => {
    const request = mount([]);
    await userEvent.click(await screen.findByRole('button', { name: t('staff.add') }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(t('staff.field.name')), 'An');
    await userEvent.type(within(dialog).getByLabelText(t('staff.field.email')), 'an@example.com');
    await userEvent.type(within(dialog).getByLabelText(t('staff.field.password')), 'short');
    await userEvent.click(within(dialog).getByRole('button', { name: t('staff.save') }));
    expect(await within(dialog).findByText(t('staff.passwordShort'))).toBeVisible();
    expect(request.mock.calls.some(([, init]) => init.method === 'POST')).toBe(false);
  });

  it('when staff is locked after confirming then a toast says so', async () => {
    mount([staff()], () => Response.json(staff({ status: 'locked' })));
    await userEvent.click(await screen.findByRole('button', { name: 'Trần Văn Minh' }));
    await userEvent.click(screen.getByRole('button', { name: t('staff.lock') }));
    const confirm = screen.getByRole('dialog', {
      name: tf('staff.lockTitle', { name: 'Trần Văn Minh' }),
    });
    await userEvent.click(within(confirm).getByRole('button', { name: t('staff.lock') }));
    expect(
      await screen.findByText(tf('staff.lockedDone', { name: 'Trần Văn Minh' })),
    ).toBeVisible();
  });

  it('when the signed-in user opens their own account then locking is disabled', async () => {
    mount([staff({ id: ME, name: 'Lan' })]);
    await userEvent.click(await screen.findByRole('button', { name: 'Lan' }));
    expect(screen.getByRole('button', { name: t('staff.lock') })).toBeDisabled();
  });

  it('when the last owner is locked then the dialog says why', async () => {
    mount([staff()], () => conflict({ reason: 'last_owner' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Trần Văn Minh' }));
    await userEvent.click(screen.getByRole('button', { name: t('staff.lock') }));
    const confirm = screen.getByRole('dialog', {
      name: tf('staff.lockTitle', { name: 'Trần Văn Minh' }),
    });
    await userEvent.click(within(confirm).getByRole('button', { name: t('staff.lock') }));
    expect(await within(confirm).findByText(t('staff.lastOwner'))).toBeVisible();
  });

  it('when the same role is given twice for one scope then submit is refused', async () => {
    const request = mount([staff()]);
    await userEvent.click(await screen.findByRole('button', { name: 'Trần Văn Minh' }));
    await userEvent.click(screen.getByRole('button', { name: t('staff.grantAdd') }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(
      within(dialog).getByRole('combobox', {
        name: new RegExp(tf('staff.grantScope', { index: 2 })),
      }),
    );
    await userEvent.click(screen.getByRole('option', { name: 'CN Trung tâm' }));
    await userEvent.click(within(dialog).getByRole('button', { name: t('staff.save') }));
    expect(await within(dialog).findByText(t('staff.grantsDuplicate'))).toBeVisible();
    expect(request.mock.calls.some(([, init]) => init.method === 'PATCH')).toBe(false);
  });
});
