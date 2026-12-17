import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Avatar } from '@/index';

it('uses first and last initials while exposing the full name', () => {
  const { rerender } = render(<Avatar name="Nguyễn Thị Ánh" size={40} />);
  expect(screen.getByRole('img', { name: 'Nguyễn Thị Ánh' })).toHaveTextContent('NÁ');
  rerender(<Avatar name="Admin" />);
  expect(screen.getByRole('img', { name: 'Admin' })).toHaveTextContent('AD');
});
