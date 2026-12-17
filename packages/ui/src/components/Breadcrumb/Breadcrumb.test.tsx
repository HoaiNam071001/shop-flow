import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Breadcrumb } from '@/index';

it('links ancestors and keeps the current item unlinked', () => {
  render(
    <Breadcrumb
      label="Vị trí"
      items={[
        { label: 'Kho', href: '/stock' },
        { label: 'Hàng', href: '/items' },
      ]}
    />,
  );
  expect(screen.getByRole('navigation', { name: 'Vị trí' })).toContainElement(
    screen.getByRole('list'),
  );
  expect(screen.getByRole('link')).toHaveAttribute('href', '/stock');
  expect(screen.getByText('Hàng')).toHaveAttribute('aria-current', 'page');
});
