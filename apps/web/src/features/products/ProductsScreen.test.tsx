import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { ROUTES } from '@/app/routes';
import { t, tf } from '@/i18n';
import { PRODUCTS_PATH, productPath } from '@/lib/catalog-api';

import {
  BRANCH_A,
  TYPE_ID,
  errorResponse,
  mountProducts,
  page,
  product,
  requestBody,
} from './products-test-support';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('debounces name or SKU and sends filters and cursor to the list API', async () => {
  const requests: URLSearchParams[] = [];
  mountProducts({
    handler: (url) => {
      if (url.pathname !== PRODUCTS_PATH) {
        return undefined;
      }
      requests.push(url.searchParams);
      return url.searchParams.has('cursor')
        ? page([{ ...product, id: BRANCH_A, name: 'Trà sen' }])
        : page([product], product.id);
    },
  });
  const user = userEvent.setup();
  await screen.findByRole('link', { name: product.name });
  const attr = screen.getByRole('combobox', { name: /Thuộc tính/ });
  expect(attr).toBeDisabled();
  expect(screen.queryByText(t('products.pickType'))).toBeNull();
  await user.click(screen.getByRole('combobox', { name: /Loại mặt hàng/ }));
  await user.click(screen.getByRole('option', { name: 'Đồ uống' }));
  await user.click(attr);
  await user.click(screen.getByRole('option', { name: 'Có đường' }));
  await user.click(screen.getByRole('combobox', { name: /Giá trị thuộc tính/ }));
  await user.click(screen.getByRole('option', { name: 'Có' }));
  await user.click(screen.getByRole('combobox', { name: /Chi nhánh bán/ }));
  await user.click(screen.getByRole('option', { name: 'Trung tâm' }));
  await user.click(screen.getByRole('combobox', { name: /Danh mục/ }));
  await user.click(screen.getByRole('option', { name: 'Trà' }));
  await user.click(screen.getByRole('radio', { name: 'Đang bán' }));
  await user.type(screen.getByRole('searchbox', { name: t('products.search') }), 'TEA');
  await waitFor(() => {
    expect(Object.fromEntries(requests.at(-1) ?? [])).toMatchObject({
      q: 'TEA',
      status: 'active',
      productTypeId: TYPE_ID,
      branchId: BRANCH_A,
      categoryId: product.categoryId,
      attributeKey: 'sweet',
      attributeValue: 'true',
    });
  });
  await user.click(await screen.findByRole('button', { name: t('products.more') }));
  expect(await screen.findByRole('link', { name: 'Trà sen' })).toBeVisible();
  expect(requests.at(-1)?.get('cursor')).toBe(product.id);
});

it('shows compact prices and accessible actions beside the loaded count and filters', async () => {
  mountProducts();
  const table = await screen.findByRole('table', { name: t('products') });
  expect(within(table).getByText('12.000 đ')).toHaveClass('sf-money-display-sm');
  expect(
    within(table).getByRole('columnheader', { name: t('products.actions') }).firstChild,
  ).toHaveClass('sf-visually-hidden');
  expect(
    within(table).getByRole('button', { name: tf('products.scopeEdit', { name: product.name }) }),
  ).toHaveAccessibleDescription('Toàn bộ (2)');
  expect(screen.getByRole('button', { name: t('products.add') })).toHaveClass('sf-btn-primary');
  const count = screen.getByRole('status');
  expect(count).toHaveTextContent(tf('products.count', { count: 1 }));
  expect(count.parentElement).toContainElement(screen.getByRole('searchbox'));
});

it('shows an empty state and then a separate state for zero search results', async () => {
  mountProducts({ handler: (url) => (url.pathname === PRODUCTS_PATH ? page([]) : undefined) });
  expect(screen.getByRole('status', { name: t('products.loading') })).toBeVisible();
  expect(await screen.findByText(t('products.empty'))).toBeVisible();
  await userEvent.type(screen.getByRole('searchbox'), 'tea');
  expect(await screen.findByText(t('products.noResults'))).toBeVisible();
});

it('retries an initial list failure', async () => {
  const list = vi
    .fn<() => Response>()
    .mockReturnValueOnce(new Response(null, { status: 500 }))
    .mockReturnValueOnce(page([product]));
  mountProducts({ handler: (url) => (url.pathname === PRODUCTS_PATH ? list() : undefined) });
  expect(await screen.findByRole('alert')).toHaveTextContent(t('products.loadFailed'));
  await userEvent.click(screen.getByRole('button', { name: t('error.retry') }));
  expect(await screen.findByRole('link', { name: product.name })).toBeVisible();
});

it('hides product writes from readers and keeps the detail link', async () => {
  mountProducts({
    manage: false,
    handler: (url) =>
      url.pathname === PRODUCTS_PATH ? page([{ ...product, status: 'active' }]) : undefined,
  });
  expect(await screen.findByRole('link', { name: product.name })).toHaveAttribute(
    'href',
    ROUTES.edit(product.id),
  );
  expect(
    screen.queryByRole('button', { name: /Thêm sản phẩm|Ngừng bán Trà|Sửa phạm vi/ }),
  ).toBeNull();
});

it('confirms stopping, resumes and reports an invalid scope branch', async () => {
  let status: 'active' | 'discontinued' = 'active';
  const patch = vi.fn();
  mountProducts({
    handler: (url, init) => {
      if (url.pathname === PRODUCTS_PATH) {
        return page([{ ...product, status }]);
      }
      if (url.pathname !== productPath(product.id) || init.method !== 'PATCH') {
        return undefined;
      }
      const body = requestBody(init);
      patch(body);
      if (body && typeof body === 'object' && 'scope' in body) {
        return errorResponse(404, 'PRODUCT_SCOPE_BRANCH_INVALID');
      }
      status = status === 'active' ? 'discontinued' : 'active';
      return Response.json({ ...product, status });
    },
  });
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Ngừng bán Trà đào' }));
  const stop = screen.getByRole('alertdialog');
  expect(patch).not.toHaveBeenCalled();
  await user.click(within(stop).getByRole('button', { name: 'Ngừng bán' }));
  await user.click(await screen.findByRole('button', { name: 'Bán lại Trà đào' }));
  await user.click(await screen.findByRole('button', { name: 'Sửa phạm vi bán của Trà đào' }));
  const scope = within(screen.getByRole('dialog'));
  await user.click(scope.getByRole('radio', { name: /Chỉ một số/ }));
  expect(scope.getByRole('button', { name: t('save') })).toBeDisabled();
  await user.click(scope.getByRole('checkbox', { name: 'Trung tâm' }));
  await user.click(scope.getByRole('button', { name: t('save') }));
  expect(await scope.findByRole('alert')).toHaveTextContent(t('products.scopeInvalidBranch'));
  expect(patch.mock.calls).toEqual([
    [{ status: 'discontinued' }],
    [{ status: 'active' }],
    [{ scope: { mode: 'only', branchIds: [BRANCH_A] } }],
  ]);
});

it('aborts the previous search request when a newer debounced query starts', async () => {
  let previous: AbortSignal | null | undefined;
  mountProducts({
    handler: (url, init) => {
      if (url.pathname !== PRODUCTS_PATH) {
        return undefined;
      }
      if (url.searchParams.get('q') === 'first') {
        previous = init.signal;
        return new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener(
            'abort',
            () => {
              reject(new DOMException('Aborted', 'AbortError'));
            },
            { once: true },
          );
        });
      }
      return page([product]);
    },
  });
  const user = userEvent.setup();
  const search = screen.getByRole('searchbox');
  await user.type(search, 'first');
  await waitFor(() => {
    expect(previous?.aborted).toBe(false);
  });
  await user.clear(search);
  await user.type(search, 'second');
  await waitFor(() => {
    expect(previous?.aborted).toBe(true);
  });
});
