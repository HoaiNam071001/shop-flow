import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Sidebar } from '@/index';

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
