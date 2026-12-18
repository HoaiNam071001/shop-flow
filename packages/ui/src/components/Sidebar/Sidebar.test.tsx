import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Sidebar, SidebarLink } from '@/index';

it('changes the current destination and shows zero counts', async () => {
  const onChange = vi.fn();
  render(
    <Sidebar
      label="Điều hướng"
      defaultValue="all"
      onChange={onChange}
      sections={[
        {
          title: 'Danh mục',
          items: [
            { id: 'all', label: 'Tất cả', icon: 'store' },
            { id: 'tea', label: 'Trà', color: 'var(--cat-green)', count: 0 },
          ],
        },
      ]}
      footer="Đã kết nối"
    />,
  );
  const first = screen.getByRole('button', { name: 'Tất cả', current: true });
  const tea = screen.getByRole('button', { name: 'Trà 0' });
  await userEvent.click(tea);
  expect(tea).toHaveAttribute('aria-current', 'true');
  expect(first).not.toHaveAttribute('aria-current');
  expect(onChange).toHaveBeenCalledWith('tea');
  expect(screen.getByRole('navigation', { name: 'Điều hướng' })).toHaveTextContent('Đã kết nối');
});

it('when items carry an href then they are links and the current one is the page', () => {
  render(
    <Sidebar
      label="Quản trị"
      value="b"
      sections={[
        {
          items: [
            { id: 'a', label: 'Sản phẩm', href: '#/a' },
            { id: 'b', label: 'Danh mục', href: '#/b' },
          ],
        },
      ]}
    />,
  );
  expect(screen.getByRole('link', { name: 'Danh mục' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Sản phẩm' })).toHaveAttribute('href', '#/a');
});

it('when a footer link is given then it is a plain link that is not the current page', () => {
  render(
    <Sidebar
      label="Quản trị"
      sections={[]}
      footer={<SidebarLink href="#/pos" label="Mở POS" icon="cart" />}
    />,
  );
  const link = screen.getByRole('link', { name: 'Mở POS' });
  expect(link).toHaveAttribute('href', '#/pos');
  expect(link).not.toHaveAttribute('aria-current');
});
