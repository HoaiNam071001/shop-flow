import { TABLE_QR_PRINT_MAX } from '@shopflow/contracts';
import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { knownToken, mountQr, NEW_TOKEN, qrTable, renderQr, FakeQr } from './table-qr-test-support';

const button = (name: string | RegExp): HTMLElement => screen.getByRole('button', { name });

it('blocks printing until every chosen table has a QR, then prints the cards', async () => {
  const user = userEvent.setup();
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
  const state = new FakeQr(true, [qrTable(1), qrTable(2, knownToken())]);
  mountQr(state);
  await screen.findByRole('checkbox', { name: 'Chọn bàn T1' });
  expect(button('In')).toBeDisabled();
  await user.click(screen.getByRole('checkbox', { name: 'Chọn bàn T1' }));
  expect(
    screen.getByText('1 bàn đã chọn chưa có mã QR. Bấm Tạo mã ở bàn đó trước khi in.'),
  ).toBeVisible();
  expect(button('In')).toBeDisabled();
  await user.click(button('Tạo mã'));
  await screen.findByText('Đã tạo mã QR cho bàn T1.');
  await waitFor(() => {
    expect(button('In')).toBeEnabled();
  });
  expect(screen.getByRole('img', { name: 'Mã QR bàn T1' })).toBeVisible();
  await user.click(button('In'));
  await waitFor(() => {
    expect(print).toHaveBeenCalledTimes(1);
  });
  expect(state.tables[0]?.token).toBe(NEW_TOKEN);
});

it('asks before replacing a QR that was already printed', async () => {
  const user = userEvent.setup();
  const state = new FakeQr(true, [qrTable(1, knownToken())]);
  mountQr(state);
  await user.click(await screen.findByRole('button', { name: 'Tạo lại mã' }));
  expect(screen.getByRole('dialog', { name: 'Tạo lại mã QR bàn T1?' })).toBeVisible();
  expect(state.calls.some((call) => call.startsWith('POST'))).toBe(false);
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hủy' }));
  expect(state.tables[0]?.token).toBe(knownToken());
  await user.click(screen.getByRole('button', { name: 'Tạo lại mã' }));
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tạo lại mã' }));
  await screen.findByText('Đã tạo lại mã bàn T1.');
  expect(state.tables[0]?.token).toBe(NEW_TOKEN);
});

it('offers to switch QR ordering on when it is off', async () => {
  const user = userEvent.setup();
  const state = new FakeQr(false, [qrTable(1)]);
  mountQr(state);
  await user.click(await screen.findByRole('button', { name: 'Bật gọi món QR' }));
  await screen.findByText('Đã bật gọi món QR cho chi nhánh.');
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: 'Bật gọi món QR' })).toBeNull();
  });
  expect(state.enabled).toBe(true);
});

it('limits one print run and filters by zone and code', async () => {
  const user = userEvent.setup();
  const count = TABLE_QR_PRINT_MAX + 1;
  const tables = Array.from({ length: count }, (_, index) => qrTable(index + 1, knownToken()));
  mountQr(new FakeQr(true, tables));
  await user.click(await screen.findByRole('switch', { name: 'Chọn tất cả bàn đang hiện' }));
  expect(screen.getByText('Mỗi lần chỉ in tối đa 100 bàn. Bỏ bớt 1 bàn.')).toBeVisible();
  expect(button('In')).toBeDisabled();
  expect(screen.getByText(`Đã chọn ${String(count)} / ${String(count)} bàn`)).toBeVisible();
  await user.type(screen.getByRole('searchbox'), 'T101{enter}');
  await waitFor(() => {
    expect(screen.getAllByRole('checkbox', { name: /^Chọn bàn/ })).toHaveLength(1);
  });
});

it('shows an empty branch with a link to draw the floor plan', async () => {
  mountQr(new FakeQr(true, []));
  expect(await screen.findByText(/Chi nhánh chưa có bàn/)).toBeVisible();
  expect(screen.getByRole('link', { name: 'Vẽ sơ đồ bàn' })).toHaveAttribute(
    'href',
    '#/floor-editor',
  );
});

it('reports a load failure and retries', async () => {
  const user = userEvent.setup();
  let fail = true;
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve(
        fail
          ? Response.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 })
          : Response.json({ enabled: true, items: [qrTable(1)], nextCursor: null }),
      ),
    ),
  );
  renderQr();
  await screen.findByText('Không tải được danh sách bàn.');
  fail = false;
  await user.click(button('Thử lại'));
  expect(await screen.findByRole('checkbox', { name: 'Chọn bàn T1' })).toBeVisible();
});
