import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { MoneyDisplay } from '@/index';

it('formats integer VND, names the amount by its label and stays quiet by default', () => {
  render(<MoneyDisplay label="Khách đưa" value={147000} />);
  const group = screen.getByRole('group', { name: 'Khách đưa' });
  expect(group).toHaveTextContent('147.000 đ');
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('opts into compact styling while keeping the same currency formatting', () => {
  const { rerender } = render(<MoneyDisplay size="sm" value={147000} />);
  expect(screen.getByText('147.000 đ')).toHaveClass('sf-money-display-sm');
  rerender(<MoneyDisplay value={147000} />);
  expect(screen.getByText('147.000 đ')).not.toHaveClass('sf-money-display-sm');
});

it('announces label and amount from one status region when live', () => {
  const { rerender } = render(<MoneyDisplay live label="Tiền thối" value={0} />);
  const status = screen.getByRole('status');
  expect(status).toHaveTextContent('Tiền thối');
  expect(status).toHaveTextContent('0 đ');
  rerender(<MoneyDisplay live label="Tiền thối" value={-53000} />);
  expect(status).toHaveTextContent('-53.000 đ');
});

it.each([1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
  'rejects %s instead of rounding',
  (value) => {
    expect(() => render(<MoneyDisplay value={value} />)).toThrow();
  },
);
