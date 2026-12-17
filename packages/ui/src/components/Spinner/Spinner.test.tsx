import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Spinner } from '@/index';

it('exposes the supplied loading message as a status', () => {
  const size = 24;
  render(<Spinner label="Đang tải" size={size} />);
  const status = screen.getByRole('status');
  expect(status).toHaveTextContent('Đang tải');
  expect(status.firstElementChild).toHaveStyle({
    width: `${String(size)}px`,
    height: `${String(size)}px`,
  });
});
