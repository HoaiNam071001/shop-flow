import { screen, waitFor, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { ROUTES } from '@/app/routes';

import {
  BRANCH,
  LIST_ROW,
  OTHER_BOOK,
  click,
  choose,
  manageApi,
  mount,
  page,
} from './price-books-test-support';
import { PRICE_BOOKS } from './price-queries';

it('when the list filters change then requests each filter and follows the cursor', async () => {
  const { user, fetch } = mount((url) => {
    if (url.searchParams.get('cursor')) {
      return page([{ ...LIST_ROW, id: OTHER_BOOK, name: 'Giá tối' }], null, 2);
    }
    return page([LIST_ROW], LIST_ROW.id, 2);
  });
  expect(screen.getByRole('status', { name: 'Đang tải bảng giá…' })).toBeVisible();
  expect(await screen.findByRole('link', { name: 'Giá chung' })).toBeVisible();
  expect(screen.getByText('Hiển thị 1/2 bảng giá')).toBeVisible();
  await click(user, 'Tải thêm');
  expect(await screen.findByRole('link', { name: 'Giá tối' })).toBeVisible();
  await user.type(screen.getByRole('searchbox', { name: 'Tên bảng giá' }), 'gia');
  await choose(user, 'Chi nhánh', 'CN Trung tâm');
  await user.click(screen.getByRole('radio', { name: 'Đang hiệu lực' }));
  await waitFor(() => {
    const urls = fetch.mock.calls.map(([raw]) => new URL(raw));
    expect(
      urls.some(
        ({ searchParams }) =>
          searchParams.get('q') === 'gia' &&
          searchParams.get('branchId') === BRANCH &&
          searchParams.get('status') === 'active' &&
          !searchParams.has('cursor'),
      ),
    ).toBe(true);
  });
  expect(screen.getByRole('link', { name: 'Quản lý chi nhánh' })).toHaveAttribute(
    'href',
    ROUTES.branches,
  );
  expect(screen.getByRole('link', { name: 'Quản lý chi nhánh' })).toHaveAttribute(
    'target',
    '_blank',
  );
});

it('when loading fails then the user can retry and see the empty state', async () => {
  let failed = true;
  const { user } = mount(() => {
    if (failed) {
      failed = false;
      return new Response(null, { status: 500 });
    }
    return page([]);
  });
  expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được danh sách bảng giá.');
  await click(user, 'Thử lại');
  expect(
    await screen.findByText('Chưa có bảng giá. Chọn “Thêm bảng giá” để bắt đầu.'),
  ).toBeVisible();
});

it('when priorities overlap then exposes the warning and can still turn the book off', async () => {
  const { user, fetch } = mount((url, request) => {
    if (request.method === 'PATCH') {
      return manageApi(url, request);
    }
    return page([{ ...LIST_ROW, conflict: { id: OTHER_BOOK, name: 'Giá tối', sku: 'CF-SUA-M' } }]);
  });
  await click(user, 'Trùng ưu tiên');
  expect(screen.getByRole('tooltip')).toHaveTextContent('Trùng với “Giá tối” (CF-SUA-M)');
  await click(user, 'Tắt bảng giá Giá chung');
  const dialog = within(screen.getByRole('alertdialog'));
  await user.click(dialog.getByRole('button', { name: 'Tắt' }));
  await waitFor(() => {
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(PRICE_BOOKS + '/' + LIST_ROW.id),
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ isActive: false }) }),
    );
  });
});

it('when the user lacks catalog management then the list and detail are read-only', async () => {
  const { user } = mount(manageApi, ROUTES.priceBooks, { manage: false });
  const book = await screen.findByRole('link', { name: 'Giá chung' });
  expect(screen.queryByRole('button', { name: 'Thêm bảng giá' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Tắt bảng giá Giá chung' })).toBeDisabled();
  await user.click(book);
  expect(await screen.findByText('Bạn chỉ có quyền xem bảng giá.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Lưu' })).toBeDisabled();
});

it('when a branch manager views a common book then it stays read-only', async () => {
  mount(manageApi, ROUTES.priceBook(LIST_ROW.id), {
    writeBranches: [BRANCH],
    viewBranches: [BRANCH],
  });
  expect(await screen.findByText('Cần quyền toàn tổ chức để sửa bảng giá chung.')).toBeVisible();
  expect(screen.getByRole('textbox', { name: 'Tên bảng giá' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Thêm dòng giá' })).not.toBeInTheDocument();
});
