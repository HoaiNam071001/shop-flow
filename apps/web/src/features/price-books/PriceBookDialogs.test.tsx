import { fireEvent, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { ROUTES } from '@/app/routes';

import { BOOK, NOW, click, choose, manageApi, mount } from './price-books-test-support';

it('when pasted SKUs are checked then reports per-line errors and applies a corrected price locally', async () => {
  const { user } = mount(manageApi, ROUTES.priceBook(BOOK));
  await click(user, 'Dán SKU và giá');
  const field = screen.getByRole('textbox', { name: 'Danh sách SKU và giá' });
  fireEvent.change(field, { target: { value: 'CF-SUA-M 32000\nMISSING -1\nCF-SUA-M 1' } });
  await click(user, 'Kiểm tra');
  expect(await screen.findByText(/Dòng 2 · SKU “MISSING” không tồn tại/)).toBeVisible();
  expect(screen.getByText('Dòng 3 · SKU “CF-SUA-M” bị lặp.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeDisabled();
  fireEvent.change(field, { target: { value: 'CF-SUA-M\t32.000' } });
  await click(user, 'Kiểm tra');
  expect(await screen.findByText('1 dòng hợp lệ. Có thể áp dụng vào bản nháp.')).toBeVisible();
  await click(user, 'Áp dụng');
  expect(screen.getByLabelText('Giá trong bảng (đồng) · CF-SUA-M')).toHaveValue('32.000');
  expect(screen.getByText('Chưa lưu')).toBeVisible();
});

it('when editing in bulk then requires a fresh preview and rounds in integer đồng', async () => {
  const { user } = mount(manageApi, ROUTES.priceBook(BOOK));
  await user.click(await screen.findByRole('checkbox', { name: 'Chọn CF-SUA-M' }));
  await click(user, 'Sửa giá hàng loạt');
  await user.type(screen.getByLabelText('Tỷ lệ giảm (%)'), '10');
  expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeDisabled();
  await click(user, 'Xem trước');
  expect(await screen.findByRole('region', { name: 'Xem trước giá hàng loạt' })).toHaveTextContent(
    '31.000 đ',
  );
  expect(screen.getByLabelText('Giá trong bảng (đồng) · CF-SUA-M')).toHaveValue('34.400');
  await choose(user, 'Thao tác', 'Tăng theo %');
  expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeDisabled();
  await click(user, 'Xem trước');
  expect(await screen.findByRole('region', { name: 'Xem trước giá hàng loạt' })).toHaveTextContent(
    '38.000 đ',
  );
  await choose(user, 'Thao tác', 'Đặt giá cố định');
  await choose(user, 'Làm tròn giá', 'Đến đồng');
  const field = screen.getByLabelText('Giá cố định (đồng)');
  await user.clear(field);
  await user.type(field, '31501');
  await click(user, 'Xem trước');
  await click(user, 'Áp dụng');
  expect(screen.getByLabelText('Giá trong bảng (đồng) · CF-SUA-M')).toHaveValue('31.501');
});

it('when simulating then shows the winning price and exclusion reasons for the chosen time', async () => {
  const { user, fetch } = mount((url, request) =>
    url.pathname.endsWith('/price-simulation')
      ? Response.json({
          price: 29000,
          priceBookId: BOOK,
          winnerName: 'Happy hour',
          items: [{ id: BOOK, name: 'Giá thấp', reason: 'lower-priority' }],
          nextCursor: null,
        })
      : manageApi(url, request),
  );
  await click(user, 'Thử tính giá');
  const dialog = within(screen.getByRole('dialog', { name: 'Thử tính giá' }));
  expect(await dialog.findByText('Giá áp dụng · Happy hour')).toBeVisible();
  expect(dialog.getByText('29.000 đ')).toBeVisible();
  expect(dialog.getByRole('region', { name: 'Các bảng không được áp dụng' })).toHaveTextContent(
    'Ưu tiên thấp hơn',
  );
  expect(dialog.getByRole('link', { name: 'Quản lý sản phẩm' })).toHaveAttribute(
    'target',
    '_blank',
  );
  expect(dialog.getByRole('link', { name: 'Quản lý chi nhánh' })).toHaveAttribute(
    'href',
    ROUTES.branches,
  );
  fireEvent.change(dialog.getByLabelText('Thời điểm'), { target: { value: '2026-12-20T14:30' } });
  expect(dialog.queryByText('Giá áp dụng · Happy hour')).not.toBeInTheDocument();
  await click(user, 'Tính giá');
  expect(await dialog.findByText('Giá áp dụng · Happy hour')).toBeVisible();
  expect(
    fetch.mock.calls.some(
      ([url]) => Date.parse(new URL(url).searchParams.get('at') ?? '') === Date.parse(NOW),
    ),
  ).toBe(true);
});
