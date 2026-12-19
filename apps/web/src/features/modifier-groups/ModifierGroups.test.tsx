import { MODIFIERS_PER_GROUP_MAX } from '@shopflow/contracts';
import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it } from 'vitest';

import {
  ICE,
  SUGAR,
  TOPPING,
  memoryApi,
  mount,
  open,
  page,
  value,
  writes,
} from './modifier-groups-test-support';

const FAILED_STATUS = 503;

it('shows selection rules, active values, prices, overflow and inactive counts', async () => {
  mount(() => page([SUGAR, ICE, TOPPING]));
  expect(await screen.findByText('Chọn một, bắt buộc')).toBeVisible();
  expect(screen.getByText('Chọn một, tùy ý')).toBeVisible();
  expect(screen.getByText('Chọn nhiều, 0–3 mục')).toBeVisible();
  expect(screen.getByText('Thạch dừa +7.000 đ')).toBeVisible();
  expect(screen.getByText('+1')).toBeVisible();
  expect(screen.getByText('1 ngừng dùng')).toBeVisible();
  expect(screen.getByText('Ngừng dùng')).toBeVisible();
  expect(screen.queryByText('Hạt sen')).not.toBeInTheDocument();
  expect(screen.queryByText('Sương sáo')).not.toBeInTheDocument();
  expect(screen.getByText('3 nhóm')).toHaveAttribute('role', 'status');
});

it('loads every cursor page and filters by type and by Vietnamese name without accents', async () => {
  const user = userEvent.setup();
  const request = mount((url) =>
    url.searchParams.has('cursor') ? page([TOPPING]) : page([ICE, SUGAR], ICE.id),
  );
  await user.click(await screen.findByRole('radio', { name: 'Chọn nhiều (topping)' }));
  expect(screen.getByRole('button', { name: TOPPING.name })).toBeVisible();
  expect(screen.queryByRole('button', { name: SUGAR.name })).not.toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: 'Chọn một' }));
  await user.type(screen.getByRole('searchbox'), 'MUC DUONG');
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: ICE.name })).not.toBeInTheDocument();
  });
  expect(screen.getByRole('button', { name: SUGAR.name })).toBeVisible();
  expect(
    request.mock.calls.some(([url]) => new URL(url).searchParams.get('cursor') === ICE.id),
  ).toBe(true);
  await user.click(screen.getByRole('radio', { name: 'Chọn nhiều (topping)' }));
  expect(screen.getByText(/Không có kết quả phù hợp/)).toBeVisible();
});

it('shows loading, reports a failed load and can retry into an empty list', async () => {
  const user = userEvent.setup();
  let failed = false;
  mount(() => {
    if (failed) {
      return page([]);
    }
    failed = true;
    return new Response(null, { status: FAILED_STATUS });
  });
  expect(screen.getByRole('status', { name: 'Đang tải nhóm tùy chọn' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Thêm nhóm' })).toBeDisabled();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Không tải được danh sách nhóm tùy chọn.',
  );
  await user.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(await screen.findByText(/Chưa có nhóm tùy chọn/)).toBeVisible();
});

it('offers a read-only dialog to a menu reader', async () => {
  const user = userEvent.setup();
  const request = mount(() => page([SUGAR]), false);
  const dialog = await open(user, SUGAR.name);
  expect(dialog.getByRole('heading', { name: 'Xem nhóm tùy chọn' })).toBeVisible();
  expect(dialog.getByLabelText('Tên nhóm')).toHaveAttribute('readonly');
  expect(dialog.getByRole('combobox', { name: /^Cách chọn/ })).toBeDisabled();
  expect(dialog.getByRole('switch', { name: 'Đang dùng' })).toBeDisabled();
  expect(
    dialog.queryByRole('button', { name: /Lưu|Thêm giá trị|Ngừng dùng|Đưa/ }),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Thêm nhóm' })).not.toBeInTheDocument();
  expect(screen.queryByRole('columnheader', { name: 'Thứ tự' })).not.toBeInTheDocument();
  expect(writes(request.mock.calls)).toEqual([]);
});

it('locks the add control at the contract limit, including stopped values', async () => {
  const user = userEvent.setup();
  const modifiers = Array.from({ length: MODIFIERS_PER_GROUP_MAX }, (_, index) =>
    value(index, `Giá trị ${String(index)}`, { isActive: index === 0 }),
  );
  mount(() => page([{ ...SUGAR, modifiers }]));
  const dialog = await open(user, SUGAR.name);
  expect(dialog.getByText('50/50 giá trị')).toHaveAttribute('role', 'status');
  expect(dialog.getByRole('button', { name: 'Thêm giá trị' })).toBeDisabled();
});

it('swaps the sort of neighboring groups and keeps keyboard focus on the moved button', async () => {
  const user = userEvent.setup();
  const request = mount(memoryApi([ICE, SUGAR]));
  const down = await screen.findByRole('button', { name: 'Đưa Mức đường xuống' });
  down.focus();
  await user.keyboard('{Enter}');
  await waitFor(() => {
    const table = within(screen.getByRole('table'));
    expect(table.getAllByRole('row')[1]).toHaveTextContent(ICE.name);
    expect(down).toHaveAttribute('aria-disabled', 'true');
    expect(down).toHaveFocus();
  });
  expect(writes(request.mock.calls)).toEqual([
    { method: 'PATCH', path: `/${ICE.id}`, body: { sort: SUGAR.sort } },
    { method: 'PATCH', path: `/${SUGAR.id}`, body: { sort: ICE.sort } },
  ]);
});

it('can move legacy groups whose sort values are equal', async () => {
  const user = userEvent.setup();
  const request = mount(memoryApi([SUGAR, { ...ICE, sort: SUGAR.sort }]));
  await user.click(await screen.findByRole('button', { name: 'Đưa Mức đá lên' }));
  await waitFor(() => {
    expect(screen.getAllByRole('row')[1]).toHaveTextContent(ICE.name);
  });
  expect(writes(request.mock.calls)).toEqual([
    { method: 'PATCH', path: `/${SUGAR.id}`, body: { sort: 1 } },
  ]);
});
