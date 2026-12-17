import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Cover } from '@/index';

it('labels the illustration independently of the supplied title and tagline', () => {
  render(<Cover title="ShopFlow UI" tagline="Gọn" alt="Lưới sản phẩm" />);
  expect(screen.getByRole('heading', { name: 'ShopFlow UI' })).toBeVisible();
  expect(screen.getByText('Gọn')).toBeVisible();
  expect(screen.getByRole('img', { name: 'Lưới sản phẩm' })).toBeInTheDocument();
});
