import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { t, tf } from '@/i18n';

import { ATTRIBUTE, mount, page, SECOND_TYPE_ID, TYPE } from './product-types-test-support';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('A10 danh sách loại mặt hàng', () => {
  it('lọc theo trạng thái và tìm tên thuộc tính không dấu trên các trang đã tải', async () => {
    const request = mount(() =>
      page([
        { ...TYPE, attributes: [ATTRIBUTE] },
        { ...TYPE, id: SECOND_TYPE_ID, key: 'food', name: 'Đồ ăn', isActive: false, behaviors: {} },
      ]),
    );
    expect(await screen.findByRole('button', { name: TYPE.name })).toBeVisible();
    expect(screen.getByText(t('productTypes.recipe'))).toBeVisible();
    expect(screen.getByText(tf('productTypes.attributeSummary', { count: 1 }))).toBeVisible();
    await userEvent.click(screen.getByRole('radio', { name: t('productTypes.off') }));
    expect(screen.getByRole('button', { name: 'Đồ ăn' })).toBeVisible();
    expect(screen.queryByRole('button', { name: TYPE.name })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: t('productTypes.all') }));
    await userEvent.type(screen.getByRole('searchbox'), 'nhiet do');
    expect(
      await screen.findByText(tf('productTypes.loadedFiltered', { count: 2, matched: 1 })),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Đồ ăn' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox'), 'x');
    expect(await screen.findByText(t('productTypes.noResults'))).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('tải thêm theo cursor và giữ các hàng tải trước', async () => {
    const request = mount((url) =>
      url.searchParams.has('cursor')
        ? page([{ ...TYPE, id: SECOND_TYPE_ID, key: 'food', name: 'Đồ ăn' }])
        : page([TYPE], TYPE.id),
    );
    expect(await screen.findByText(tf('productTypes.loaded', { count: 1 }))).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: t('productTypes.more') }));
    expect(await screen.findByRole('button', { name: 'Đồ ăn' })).toBeVisible();
    expect(screen.getByRole('button', { name: TYPE.name })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(tf('productTypes.loaded', { count: 2 }));
    expect(request.mock.calls[1]?.[0]).toContain(`cursor=${TYPE.id}`);
    expect(screen.queryByRole('button', { name: t('productTypes.more') })).not.toBeInTheDocument();
  });

  it('hiện lỗi tải và có thể thử lại', async () => {
    let failed = false;
    mount(() => {
      if (!failed) {
        failed = true;
        return new Response(null, { status: 500 });
      }
      return page([TYPE]);
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(t('productTypes.loadError'));
    await userEvent.click(screen.getByRole('button', { name: t('error.retry') }));
    expect(await screen.findByRole('button', { name: TYPE.name })).toBeVisible();
  });
});
