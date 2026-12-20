import { PERMISSIONS } from '@shopflow/contracts';
import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  CENTER,
  DISTRICT,
  WORKSPACE_KEY,
  rememberChoice,
  renderApp,
  stubApi,
  userWith,
} from './app-test-support';
import { ROUTES } from './routes';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
  window.location.hash = '';
});

describe('C02 workspace choice', () => {
  it('when the user has several branches then they pick one and a workspace, and it is remembered', async () => {
    stubApi();
    renderApp();
    const user = userEvent.setup();

    expect(
      await screen.findByRole('heading', { name: 'Chọn chi nhánh và khu vực làm việc' }),
    ).toBeInTheDocument();
    await user.click(await screen.findByRole('radio', { name: 'CN Quận 7' }));
    await user.click(screen.getByRole('radio', { name: 'Quản trị' }));
    await user.click(screen.getByRole('checkbox', { name: 'Ghi nhớ lựa chọn trên thiết bị này' }));
    await user.click(screen.getByRole('button', { name: 'Vào làm việc' }));

    await waitFor(() => {
      expect(window.location.hash).toBe('#/products');
    });
    expect(JSON.parse(localStorage.getItem(WORKSPACE_KEY) ?? 'null')).toMatchObject({
      branchId: DISTRICT.id,
      space: 'admin',
    });
  });

  it('when there are three branches then a search narrows them, ignoring Vietnamese marks', async () => {
    const third = { id: '0198a000-0000-7000-8000-0000000000b3', name: 'CN Thủ Đức' };
    stubApi({ branches: [CENTER, DISTRICT, third] });
    renderApp();

    await userEvent.type(
      await screen.findByRole('searchbox', { name: 'Tìm chi nhánh' }),
      'thu duc',
    );

    expect(screen.getByRole('radio', { name: 'CN Thủ Đức' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'CN Quận 7' })).not.toBeInTheDocument();
  });

  it('when there is one branch and one workspace then the screen is skipped', async () => {
    stubApi({ branches: [CENTER] });
    const manager = userWith({
      roleKey: 'catalog',
      branchId: CENTER.id,
      permissions: [PERMISSIONS.CATALOG_MANAGE],
    });
    renderApp({ user: manager });

    await waitFor(() => {
      expect(window.location.hash).toBe(ROUTES.productTypes);
    });
  });

  it('when the user has no branch then a warning explains and only sign-out is offered', async () => {
    stubApi({ branches: [] });
    renderApp({ user: userWith() });

    expect(await screen.findByText(/Bạn chưa được phân chi nhánh/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Vào làm việc' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeInTheDocument();
  });
});

describe('admin shell', () => {
  it('when a workspace is remembered then the home page opens its first screen', async () => {
    stubApi();
    rememberChoice(CENTER.id, 'admin');
    renderApp({ route: '#/' });

    await waitFor(() => {
      expect(window.location.hash).toBe('#/products');
    });
  });

  it('when an admin screen opens then the shell shows its section, title and status', async () => {
    stubApi();
    rememberChoice(CENTER.id, 'admin');
    renderApp({ route: ROUTES.categories });
    const nav = await screen.findByRole('navigation', { name: 'Điều hướng quản trị' });
    expect(within(nav).getByRole('link', { name: 'Danh mục' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Mở màn bán hàng (POS)' })).toHaveAttribute(
      'href',
      '#/pos',
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Danh mục' })).toBeInTheDocument();
    expect(screen.getByText('Hàng hóa / Danh mục')).toBeInTheDocument();
    expect(await screen.findByText('Đang kết nối')).toBeInTheDocument();
  });

  it('when the user lacks the permission in this branch then the 403 page names it', async () => {
    stubApi();
    const cashier = userWith(
      { roleKey: 'manager', branchId: CENTER.id, permissions: [PERMISSIONS.CATALOG_MANAGE] },
      { roleKey: 'cashier', branchId: DISTRICT.id, permissions: [PERMISSIONS.TABLE_VIEW] },
    );
    rememberChoice(DISTRICT.id, 'pos', cashier);
    renderApp({ user: cashier, route: ROUTES.categories });
    expect(await screen.findByRole('heading', { name: 'Không có quyền' })).toBeInTheDocument();
    expect(screen.getByText('Xem thực đơn')).toBeInTheDocument();
    expect(screen.getByText('FORBIDDEN')).toBeInTheDocument();
  });

  it('when the user only has menu.view then A11 opens with read-only controls', async () => {
    stubApi({ branches: [CENTER] });
    const reader = userWith({
      roleKey: 'reader',
      branchId: CENTER.id,
      permissions: [PERMISSIONS.MENU_VIEW],
    });
    rememberChoice(CENTER.id, 'admin', reader);
    renderApp({ user: reader, route: ROUTES.categories });
    expect(await screen.findByText('Chưa có danh mục.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Thêm danh mục' })).not.toBeInTheDocument();
  });

  it('opens A14 in the admin frame for a menu reader', async () => {
    stubApi({ branches: [CENTER] });
    const reader = userWith({
      roleKey: 'reader',
      branchId: null,
      permissions: [PERMISSIONS.MENU_VIEW],
    });
    rememberChoice(CENTER.id, 'admin', reader);
    renderApp({ user: reader, route: ROUTES.modifierGroups });

    expect(await screen.findByRole('heading', { name: 'Nhóm tùy chọn và topping' })).toBeVisible();
    expect(screen.getByText('Hàng hóa / Nhóm tùy chọn')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Nhóm tùy chọn' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.queryByRole('button', { name: 'Thêm nhóm' })).not.toBeInTheDocument();
  });

  it('when the address matches no screen then the 404 page shows', async () => {
    stubApi();
    rememberChoice(CENTER.id, 'admin');
    renderApp({ route: '#/nowhere' });

    expect(await screen.findByRole('heading', { name: 'Không tìm thấy' })).toBeInTheDocument();
  });
});

describe('workspace choice over time', () => {
  it('when the saved branch is no longer reachable then the workspace screen asks again', async () => {
    const gone = '0198a000-0000-7000-8000-0000000000b9';
    stubApi();
    rememberChoice(gone, 'admin');
    renderApp({ route: '#/products' });

    expect(await screen.findByRole('radio', { name: 'CN Trung tâm' })).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Điều hướng quản trị' }),
    ).not.toBeInTheDocument();
  });

  it('when the user opens the picker on purpose then it is not skipped, and entering replaces history', async () => {
    stubApi({ branches: [CENTER] });
    const manager = userWith({
      roleKey: 'catalog',
      branchId: CENTER.id,
      permissions: [PERMISSIONS.CATALOG_MANAGE],
    });
    rememberChoice(CENTER.id, 'admin', manager);
    renderApp({ user: manager, route: '#/workspace' });
    const before = window.history.length;

    await userEvent.click(await screen.findByRole('button', { name: 'Vào làm việc' }));

    await waitFor(() => {
      expect(window.location.hash).toBe(ROUTES.productTypes);
    });
    expect(window.history.length).toBe(before);
  });

  it('when a remembered choice is entered again then it stays remembered', async () => {
    stubApi();
    rememberChoice(CENTER.id, 'admin');
    renderApp({ route: '#/workspace' });

    expect(
      await screen.findByRole('checkbox', { name: 'Ghi nhớ lựa chọn trên thiết bị này' }),
    ).toBeChecked();
  });

  it('when the admin switches to a branch without the screen then the 403 page shows', async () => {
    stubApi();
    const mixed = userWith(
      {
        roleKey: 'manager',
        branchId: CENTER.id,
        permissions: [PERMISSIONS.CATALOG_MANAGE, PERMISSIONS.TABLE_VIEW, PERMISSIONS.MENU_VIEW],
      },
      { roleKey: 'manager', branchId: DISTRICT.id, permissions: [PERMISSIONS.TABLE_VIEW] },
    );
    rememberChoice(CENTER.id, 'pos', mixed);
    renderApp({ user: mixed, route: ROUTES.categories });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Chi nhánh: CN Trung tâm' }));
    await user.click(screen.getByRole('menuitem', { name: 'CN Quận 7' }));
    expect(await screen.findByRole('heading', { name: 'Không có quyền' })).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem(WORKSPACE_KEY) ?? 'null')).toMatchObject({
      branchId: DISTRICT.id,
    });
  });
});

describe('connection and theme', () => {
  it('when the server is out of reach during a POS shift then a banner offers a retry', async () => {
    stubApi({ healthy: false });
    rememberChoice(CENTER.id, 'pos');
    renderApp({ route: '#/pos' });

    expect(
      await screen.findByText('Mất kết nối máy chủ. Đang thử kết nối lại…'),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Thử lại' })[0]).toBeInTheDocument();
  });

  it('switches between light and dark themes', async () => {
    stubApi();
    rememberChoice(CENTER.id, 'admin');
    renderApp({ route: '#/products' });

    await userEvent.click(await screen.findByRole('button', { name: 'Giao diện tối' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Giao diện sáng' }));
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});

describe('floor editor route', () => {
  it('opens the read-only editor for a table reader while hiding it from settings navigation', async () => {
    stubApi();
    const viewer = userWith({
      roleKey: 'viewer',
      branchId: CENTER.id,
      permissions: [PERMISSIONS.TABLE_VIEW],
    });
    rememberChoice(CENTER.id, 'pos', viewer);
    renderApp({ user: viewer, route: ROUTES.floorEditor });
    expect(await screen.findByRole('heading', { name: 'Thiết kế sơ đồ bàn' })).toBeVisible();
    expect(await screen.findByText('Bạn chỉ có quyền xem sơ đồ bàn.')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Sơ đồ bàn' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'In QR bàn' })).toBeNull();
  });

  it('shows the settings link and editor tools to a branch manager', async () => {
    stubApi();
    const manager = userWith({
      roleKey: 'manager',
      branchId: CENTER.id,
      permissions: [PERMISSIONS.TABLE_VIEW, PERMISSIONS.BRANCH_MANAGE],
    });
    rememberChoice(CENTER.id, 'admin', manager);
    renderApp({ user: manager, route: ROUTES.floorEditor });
    expect(await screen.findByRole('link', { name: 'Sơ đồ bàn' })).toHaveAttribute(
      'href',
      ROUTES.floorEditor,
    );
    for (const link of await screen.findAllByRole('link', { name: 'In QR bàn' })) {
      expect(link).toHaveAttribute('href', ROUTES.tableQr);
    }
    expect(await screen.findByRole('button', { name: '+ Khu vực' })).toBeEnabled();
  });
});
