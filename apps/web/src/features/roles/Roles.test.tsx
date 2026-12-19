import { PERMISSIONS, type Role } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { t, tf } from '@/i18n';

import { RolesScreen } from './RolesScreen';

const role = (overrides: Partial<Role>): Role => ({
  id: '0198d000-0000-7000-8000-000000000001',
  key: 'x',
  name: 'X',
  isSystem: false,
  userCount: 0,
  permissions: [],
  inherits: [],
  ...overrides,
});

const waiter = role({
  id: '0198d000-0000-7000-8000-000000000010',
  key: 'waiter',
  name: 'Phục vụ',
  isSystem: true,
  permissions: [PERMISSIONS.MENU_VIEW],
});
const cashier = role({
  id: '0198d000-0000-7000-8000-000000000011',
  key: 'cashier',
  name: 'Thu ngân',
  isSystem: true,
  inherits: ['waiter'],
  permissions: [PERMISSIONS.MENU_VIEW, PERMISSIONS.PAYMENT_TAKE],
});
const custom = role({
  id: '0198d000-0000-7000-8000-000000000012',
  key: 'custom_a',
  name: 'Ca tối',
  permissions: [PERMISSIONS.MENU_VIEW],
});

type Respond = (url: URL, init: RequestInit) => Response;

function mount(roles: Role[], onWrite: Respond = () => Response.json(custom)) {
  const request = vi.fn((url: string, init: RequestInit) =>
    init.method !== undefined && init.method !== 'GET'
      ? onWrite(new URL(url, 'http://localhost'), init)
      : Response.json({ items: roles, nextCursor: null }),
  );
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
      <RolesScreen token="token" userId="u1" frame={frame} />
    </QueryClientProvider>,
  );
  return request;
}

function bodyText(body: unknown): string {
  return typeof body === 'string' ? body : '';
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('A41 Role và permission', () => {
  it('when roles load then every role has a checkbox, and default roles carry a badge', async () => {
    mount([waiter, cashier, custom]);
    expect(await screen.findAllByText(t('roles.default'))).toHaveLength(2);
    expect(screen.getAllByRole('checkbox')).toHaveLength(29 * 3);
    expect(
      screen.getByRole('checkbox', {
        name: tf('roles.cell', { role: 'Thu ngân', permission: t('roles.perm.payment.take') }),
      }),
    ).toBeChecked();
  });

  it('when a default role is ticked then saving sends its new permission set', async () => {
    const request = mount([waiter]);
    await userEvent.click(
      await screen.findByRole('checkbox', {
        name: tf('roles.cell', { role: 'Phục vụ', permission: t('roles.perm.order.void') }),
      }),
    );
    await userEvent.click(screen.getByRole('button', { name: t('roles.saveChanges') }));
    const patch = request.mock.calls.find(([, init]) => init.method === 'PATCH');
    expect(JSON.parse(bodyText(patch?.[1].body))).toEqual({
      permissions: [PERMISSIONS.MENU_VIEW, PERMISSIONS.ORDER_VOID],
    });
  });

  it('when the owner role is shown then staff and role management cannot be unticked', async () => {
    const owner = role({
      id: '0198d000-0000-7000-8000-000000000020',
      key: 'owner',
      name: 'Chủ / Admin',
      isSystem: true,
      permissions: [PERMISSIONS.USER_MANAGE, PERMISSIONS.ROLE_MANAGE, PERMISSIONS.MENU_VIEW],
    });
    mount([owner]);
    const box = (permission: string) =>
      screen.findByRole('checkbox', {
        name: tf('roles.cell', { role: 'Chủ / Admin', permission }),
      });
    expect(await box(t('roles.perm.user.manage'))).toBeDisabled();
    expect(await box(t('roles.perm.role.manage'))).toBeDisabled();
    expect(await box(t('roles.perm.menu.view'))).toBeEnabled();
  });

  it('when a permission is ticked then a save bar appears and saving sends the full set', async () => {
    const request = mount([waiter, custom]);
    const box = await screen.findByRole('checkbox', {
      name: tf('roles.cell', { role: 'Ca tối', permission: t('roles.perm.payment.take') }),
    });
    await userEvent.click(box);
    expect(screen.getByRole('status')).toHaveTextContent('“Ca tối”');
    expect(box.closest('td')?.className).toMatch(/changed/);
    await userEvent.click(screen.getByRole('button', { name: t('roles.saveChanges') }));
    expect(
      await screen.findByText(tf('roles.savedPermissions', { names: '“Ca tối”' })),
    ).toBeVisible();
    const patch = request.mock.calls.find(([, init]) => init.method === 'PATCH');
    expect(JSON.parse(bodyText(patch?.[1].body))).toEqual({
      permissions: [PERMISSIONS.MENU_VIEW, PERMISSIONS.PAYMENT_TAKE],
    });
  });

  it('when an edit is undone by hand then the save bar goes away', async () => {
    mount([custom]);
    const box = await screen.findByRole('checkbox', {
      name: tf('roles.cell', { role: 'Ca tối', permission: t('roles.perm.menu.view') }),
    });
    await userEvent.click(box);
    await userEvent.click(box);
    expect(screen.queryByRole('button', { name: t('roles.saveChanges') })).not.toBeInTheDocument();
  });

  it('when a role name is taken then the dialog shows the error under the name', async () => {
    mount([waiter], () =>
      Response.json(
        { error: { code: 'CONFLICT', message: 'x', details: { reason: 'name_taken' } } },
        { status: 409 },
      ),
    );
    await userEvent.click(await screen.findByRole('button', { name: t('roles.add') }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(t('roles.field.name')), 'Phục vụ');
    await userEvent.click(within(dialog).getByRole('button', { name: t('roles.save') }));
    expect(await within(dialog).findByText(t('roles.nameTaken'))).toBeVisible();
  });

  it('when a role in use is deleted then the dialog explains it stays', async () => {
    mount([{ ...custom, userCount: 2 }]);
    await userEvent.click(
      await screen.findByRole('button', { name: tf('roles.editTitle', { name: 'Ca tối' }) }),
    );
    await userEvent.click(screen.getByRole('button', { name: t('roles.delete') }));
    expect(
      await screen.findByText(tf('roles.busyBody', { name: 'Ca tối', count: 2 })),
    ).toBeVisible();
  });

  it('when the search matches nothing then the empty text shows', async () => {
    mount([custom]);
    await userEvent.type(await screen.findByRole('searchbox'), 'zzz{Enter}');
    expect(await screen.findByText(t('roles.empty'))).toBeVisible();
  });
});
