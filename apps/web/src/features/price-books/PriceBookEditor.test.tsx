import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { ROUTES } from '@/app/routes';
import { CATEGORIES_PATH } from '@/lib/catalog-api';

import {
  BOOK,
  BRANCH,
  CATEGORY,
  DETAIL,
  LINE,
  OTHER_LINE,
  click,
  choose,
  detailWith,
  editBody,
  manageApi,
  mount,
} from './price-books-test-support';
import { PRICE_VARIANTS } from './price-queries';

it('when saving a new branch book then converts UTC+7 to UTC and opens its detail', async () => {
  const { user, fetch } = mount(manageApi, ROUTES.priceBooks, { writeBranches: [BRANCH] });
  await click(user, 'Thêm bảng giá');
  const name = await screen.findByRole('textbox', { name: 'Tên bảng giá' });
  await user.type(name, 'Giá mới');
  fireEvent.change(screen.getByLabelText('Hiệu lực từ'), { target: { value: '2026-12-20T14:30' } });
  await click(user, 'Lưu');
  expect(await screen.findByText('Đã lưu bảng giá.')).toBeVisible();
  expect(editBody(fetch)).toMatchObject({
    book: { name: 'Giá mới', branchId: BRANCH, validFrom: '2026-12-20T07:30:00.000Z' },
  });
  await waitFor(() => {
    expect(window.location.hash).toBe(ROUTES.priceBook(BOOK));
  });
});

it('when saving fails then retains the line edit and retries the same draft', async () => {
  let failed = true;
  const { user, fetch } = mount((url, request) => {
    if (url.pathname.endsWith('/draft') && failed) {
      failed = false;
      return new Response(null, { status: 500 });
    }
    return manageApi(url, request);
  }, ROUTES.priceBook(BOOK));
  const price = await screen.findByLabelText('Giá trong bảng (đồng) · CF-SUA-M');
  await user.clear(price);
  await user.type(price, '33000');
  await click(user, 'Lưu');
  expect(await screen.findByRole('alert')).toHaveTextContent('Không lưu được bảng giá.');
  expect(price).toHaveValue('33.000');
  expect(screen.getByText('Chưa lưu')).toBeVisible();
  expect(editBody(fetch)).toMatchObject({ upserts: [{ variantId: LINE.variantId, price: 33000 }] });
  await click(user, 'Lưu');
  expect(await screen.findByText('Đã lưu bảng giá.')).toBeVisible();
  expect(screen.queryByText('Chưa lưu')).not.toBeInTheDocument();
});

it('when leaving a dirty draft then cancel keeps it and discard exits', async () => {
  const { user } = mount(manageApi, ROUTES.priceBook(BOOK));
  await user.type(await screen.findByRole('textbox', { name: 'Tên bảng giá' }), '!');
  const unload = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(unload);
  expect(unload.defaultPrevented).toBe(true);
  await user.click(screen.getByRole('link', { name: 'Danh mục' }));
  expect(screen.getByRole('alertdialog')).toHaveTextContent('Các thay đổi chưa lưu sẽ mất.');
  await click(user, 'Hủy');
  expect(screen.getByRole('textbox', { name: 'Tên bảng giá' })).toHaveValue('Giá chung!');
  await click(user, 'Về danh sách');
  await click(user, 'Bỏ thay đổi');
  await waitFor(() => {
    expect(window.location.hash).toBe(ROUTES.priceBooks);
  });
});

it('when adding and removing variants then submits only the changed lines with the book', async () => {
  const { user, fetch } = mount((url, request) => {
    if (url.pathname === CATEGORIES_PATH) {
      return Response.json([
        { id: CATEGORY, name: 'Cà phê', parentId: null, sort: 0, isActive: true, color: null },
      ]);
    }
    return manageApi(url, request);
  }, ROUTES.priceBook(BOOK));
  await click(user, 'Thêm dòng giá');
  const dialog = within(screen.getByRole('dialog', { name: 'Chọn biến thể' }));
  expect(dialog.getByRole('link', { name: 'Quản lý sản phẩm' })).toHaveAttribute(
    'href',
    ROUTES.products,
  );
  expect(dialog.getByRole('link', { name: 'Quản lý danh mục' })).toHaveAttribute(
    'href',
    ROUTES.categories,
  );
  expect(await dialog.findByRole('checkbox', { name: /CF-SUA-M/ })).toBeDisabled();
  await choose(user, 'Danh mục', 'Cà phê');
  await user.type(dialog.getByRole('searchbox'), 'CF-SUA-L');
  await waitFor(() => {
    expect(
      fetch.mock.calls.some(([raw]) => {
        const url = new URL(raw);
        return (
          url.pathname === PRICE_VARIANTS &&
          url.searchParams.get('q') === 'CF-SUA-L' &&
          url.searchParams.get('categoryId') === CATEGORY
        );
      }),
    ).toBe(true);
  });
  await user.click(await dialog.findByRole('checkbox', { name: /CF-SUA-L/ }));
  await click(user, 'Thêm 1 biến thể');
  await click(user, 'Xóa dòng CF-SUA-M');
  expect(screen.queryByLabelText('Giá trong bảng (đồng) · CF-SUA-M')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Giá trong bảng (đồng) · CF-SUA-L')).toHaveValue('42.000');
  await click(user, 'Lưu');
  await waitFor(() => {
    expect(editBody(fetch)).toMatchObject({
      removed: [LINE.variantId],
      upserts: [{ variantId: OTHER_LINE.variantId, price: 42000 }],
    });
  });
});

it('when loading a book with multiple pages then all rows can be selected together', async () => {
  const { user } = mount(
    (url) =>
      url.searchParams.has('cursor')
        ? detailWith(OTHER_LINE)
        : Response.json({ ...DETAIL, nextCursor: LINE.variantId }),
    ROUTES.priceBook(BOOK),
  );
  const select = await screen.findByRole('checkbox', { name: 'Chọn tất cả dòng giá' });
  await user.click(select);
  expect(screen.getByText('Đã chọn 2 dòng')).toBeVisible();
});
