import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it } from 'vitest';

import {
  SUGAR,
  choose,
  memoryApi,
  mount,
  open,
  value,
  writes,
} from './modifier-groups-test-support';

const EXTRA_PRICE = 7000;
const FAILURE = 503;
const CONFLICT = 409;
const groupPath = `/${SUGAR.id}`;
const collection = `${groupPath}/modifiers`;

function idAt(index: number): string {
  return value(index, '').id;
}

it.each([
  { mode: 'Chọn một', min: 1, max: 1 },
  { mode: 'Chọn một tùy ý', min: 0, max: 1 },
  { mode: 'Chọn nhiều', min: 0, max: 2 },
])('creates a group in mode $mode using one POST', async ({ mode, min, max }) => {
  const user = userEvent.setup();
  const request = mount(memoryApi([]));
  const dialog = await open(user);
  await user.type(dialog.getByLabelText('Tên nhóm'), 'Cỡ ly');
  await user.type(dialog.getByLabelText('Tên giá trị 1'), 'Ly nhỏ');
  if (mode === 'Chọn nhiều') {
    await choose(user, 'Cách chọn', 'Chọn nhiều');
    const maximum = dialog.getByLabelText('Chọn tối đa');
    await user.clear(maximum);
    await user.type(maximum, String(max));
    await user.click(dialog.getByRole('button', { name: 'Thêm giá trị' }));
    await user.type(dialog.getByLabelText('Tên giá trị 2'), 'Ly lớn');
    const price = dialog.getByLabelText('Giá cộng thêm của giá trị 2');
    await user.clear(price);
    await user.type(price, String(EXTRA_PRICE));
  }
  if (mode === 'Chọn một tùy ý') {
    await choose(user, 'Bắt buộc chọn', 'Không');
  }
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã thêm nhóm tùy chọn.')).toBeVisible();
  const modifiers = [{ name: 'Ly nhỏ', priceDelta: 0, isActive: true, sort: 0 }];
  if (max === 2) {
    modifiers.push({ name: 'Ly lớn', priceDelta: EXTRA_PRICE, isActive: true, sort: 1 });
  }
  expect(writes(request.mock.calls)).toEqual([
    {
      path: '',
      method: 'POST',
      body: { name: 'Cỡ ly', minSelect: min, maxSelect: max, isActive: true, sort: 0, modifiers },
    },
  ]);
});

it('sends only fields that changed, including group and value lifecycle changes', async () => {
  const user = userEvent.setup();
  const request = mount(memoryApi([SUGAR]));
  const dialog = await open(user, SUGAR.name);
  await user.click(dialog.getByRole('switch', { name: 'Đang dùng' }));
  await user.click(dialog.getAllByRole('button', { name: 'Ngừng dùng' })[0] ?? document.body);
  expect(dialog.getByLabelText('Tên giá trị 1')).toHaveAttribute('readonly');
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu nhóm tùy chọn.')).toBeVisible();
  expect(writes(request.mock.calls)).toEqual([
    { path: groupPath, method: 'PATCH', body: { isActive: false } },
    { path: `${collection}/${idAt(0)}`, method: 'PATCH', body: { isActive: false } },
  ]);
  const reopened = await open(user, SUGAR.name);
  await user.click(reopened.getByRole('button', { name: 'Dùng lại' }));
  await user.click(reopened.getByRole('button', { name: 'Lưu' }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  expect(writes(request.mock.calls).at(-1)).toEqual({
    path: `${collection}/${idAt(0)}`,
    method: 'PATCH',
    body: { isActive: true },
  });
});

it('retries a failed row without repeating the saved group, PATCH or new value', async () => {
  const user = userEvent.setup();
  const api = memoryApi([SUGAR]);
  let failed = false;
  const request = mount((url, init) => {
    if (!failed && init.method === 'PATCH' && url.pathname.endsWith(idAt(1))) {
      failed = true;
      return new Response(null, { status: FAILURE });
    }
    return api(url, init);
  });
  const dialog = await open(user, SUGAR.name);
  await user.type(dialog.getByLabelText('Tên nhóm'), ' mới');
  await user.type(dialog.getByLabelText('Tên giá trị 1'), ' A');
  await user.type(dialog.getByLabelText('Tên giá trị 2'), ' B');
  await user.click(dialog.getByRole('button', { name: 'Thêm giá trị' }));
  await user.type(dialog.getByLabelText('Tên giá trị 3'), 'Không đường');
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(await dialog.findByText('Không lưu được giá trị này.')).toHaveAttribute('role', 'alert');
  expect(dialog.queryByRole('button', { name: 'Xóa' })).not.toBeInTheDocument();
  await user.click(dialog.getByRole('button', { name: 'Thử lại' }));
  expect(await screen.findByText('Đã lưu nhóm tùy chọn.')).toBeVisible();
  expect(writes(request.mock.calls).map(({ method, path }) => [method, path])).toEqual([
    ['PATCH', groupPath],
    ['PATCH', `${collection}/${idAt(0)}`],
    ['PATCH', `${collection}/${idAt(1)}`],
    ['POST', collection],
    ['PATCH', `${collection}/${idAt(1)}`],
  ]);
});

it('explains the server capacity conflict and lets the user remove the unsaved row', async () => {
  const user = userEvent.setup();
  const api = memoryApi([SUGAR]);
  const request = mount((url, init) =>
    init.method === 'POST' ? new Response(null, { status: CONFLICT }) : api(url, init),
  );
  const dialog = await open(user, SUGAR.name);
  await user.click(dialog.getByRole('button', { name: 'Thêm giá trị' }));
  await user.type(dialog.getByLabelText('Tên giá trị 3'), 'Không đường');
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(await dialog.findByText('Nhóm đã đủ 50 giá trị, kể cả giá trị ngừng dùng.')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Xóa' }));
  await user.click(dialog.getByRole('button', { name: 'Thử lại' }));
  expect(await screen.findByText('Đã lưu nhóm tùy chọn.')).toBeVisible();
  expect(writes(request.mock.calls)).toHaveLength(1);
});

it('saves value positions when reordering rows', async () => {
  const user = userEvent.setup();
  const request = mount(memoryApi([SUGAR]));
  const dialog = await open(user, SUGAR.name);
  await user.click(dialog.getByRole('button', { name: 'Đưa Nhiều đường lên' }));
  expect(dialog.getByLabelText('Tên giá trị 1')).toHaveValue('Nhiều đường');
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu nhóm tùy chọn.')).toBeVisible();
  expect(writes(request.mock.calls)).toEqual([
    { path: `${collection}/${idAt(1)}`, method: 'PATCH', body: { sort: 0 } },
    { path: `${collection}/${idAt(0)}`, method: 'PATCH', body: { sort: 1 } },
  ]);
});

it('allows one in-flight create and shows a safe error when the request fails', async () => {
  const user = userEvent.setup();
  let reject = (_response: Response): void => {
    throw new Error('POST was not started');
  };
  const request = mount((_, init) =>
    init.method === 'POST'
      ? new Promise<Response>((resolve) => {
          reject = resolve;
        })
      : Response.json({ items: [], nextCursor: null }),
  );
  const dialog = await open(user);
  await user.type(dialog.getByLabelText('Tên nhóm'), 'Thêm');
  await user.type(dialog.getByLabelText('Tên giá trị 1'), 'Thạch');
  const save = dialog.getByRole('button', { name: 'Lưu' });
  await user.dblClick(save);
  expect(save).toBeDisabled();
  expect(writes(request.mock.calls)).toHaveLength(1);
  reject(new Response('internal failure', { status: FAILURE }));
  const alert = await within(screen.getByRole('dialog')).findByRole('alert');
  expect(alert).toHaveTextContent('Không lưu được nhóm tùy chọn.');
  expect(alert).not.toHaveTextContent('internal failure');
});
