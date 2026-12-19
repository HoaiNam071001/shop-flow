import { fireEvent } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { SUGAR, choose, memoryApi, mount, open, writes } from './modifier-groups-test-support';

it('requires names and rejects a negative or fractional price', async () => {
  const user = userEvent.setup();
  const request = mount(memoryApi([]));
  const dialog = await open(user);
  const price = dialog.getByLabelText('Giá cộng thêm của giá trị 1');
  expect(price).toHaveAttribute('min', '0');
  fireEvent.change(price, { target: { value: '-1' } });
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(dialog.getByLabelText('Tên nhóm')).toHaveAccessibleDescription('Nhập tên nhóm.');
  expect(dialog.getByLabelText('Tên giá trị 1')).toHaveAccessibleDescription('Nhập tên giá trị.');
  expect(price).toHaveAccessibleDescription(/số nguyên không âm/);
  fireEvent.change(price, { target: { value: '3.5' } });
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(price).toHaveAccessibleDescription(/số nguyên không âm/);
  expect(writes(request.mock.calls)).toEqual([]);
});

it('validates the minimum and maximum against each other and the active value count', async () => {
  const user = userEvent.setup();
  const request = mount(memoryApi([SUGAR]));
  const dialog = await open(user, SUGAR.name);
  await choose(user, 'Cách chọn', 'Chọn nhiều');
  const min = dialog.getByLabelText('Chọn tối thiểu');
  const max = dialog.getByLabelText('Chọn tối đa');
  fireEvent.change(min, { target: { value: '4' } });
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(min).toHaveAccessibleDescription('Tối thiểu không được lớn hơn tối đa.');
  expect(max).toHaveAccessibleDescription('Tối đa không được vượt quá số giá trị đang dùng.');
  fireEvent.change(max, { target: { value: '1.5' } });
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(max).toHaveAccessibleDescription('Nhập số nguyên từ 1 trở lên.');
  expect(writes(request.mock.calls)).toEqual([]);
});

it('requires at least one active value', async () => {
  const user = userEvent.setup();
  const request = mount(memoryApi([SUGAR]));
  const dialog = await open(user, SUGAR.name);
  for (const button of dialog.getAllByRole('button', { name: 'Ngừng dùng' })) {
    await user.click(button);
  }
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(await dialog.findByText('Cần ít nhất một giá trị đang dùng.')).toBeVisible();
  expect(writes(request.mock.calls)).toEqual([]);
});

it('flags duplicate active names without accents and allows the same name when one value is stopped', async () => {
  const user = userEvent.setup();
  const request = mount(memoryApi([SUGAR]));
  const dialog = await open(user, SUGAR.name);
  const second = dialog.getByLabelText('Tên giá trị 2');
  await user.clear(second);
  await user.type(second, 'IT DUONG');
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(second).toHaveAccessibleDescription('Tên giá trị đang dùng không được trùng nhau.');
  expect(dialog.getByLabelText('Tên giá trị 1')).toHaveAccessibleDescription(
    'Tên giá trị đang dùng không được trùng nhau.',
  );
  expect(writes(request.mock.calls)).toEqual([]);
  const stop = dialog.getAllByRole('button', { name: 'Ngừng dùng' }).at(-1);
  expect(stop).toBeDefined();
  if (stop) {
    await user.click(stop);
  }
  await user.click(dialog.getByRole('button', { name: 'Lưu' }));
  expect(writes(request.mock.calls)).toHaveLength(1);
});
