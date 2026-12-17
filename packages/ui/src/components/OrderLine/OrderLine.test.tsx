import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { OrderLine } from '@/index';

const line = { name: 'Cà phê', price: 35000, incrementLabel: 'Thêm', decrementLabel: 'Giảm' };

it('displays the line total and locks only decreases after sending', async () => {
  const change = vi.fn();
  render(
    <OrderLine {...line} qty={2} options="Size L" sent sentLabel="Đã gửi" onQtyChange={change} />,
  );
  expect(screen.getByText('70.000 đ')).toBeVisible();
  expect(screen.getByText('Size L')).toBeVisible();
  expect(screen.getByText('Đã gửi')).toBeVisible();
  const stepper = within(screen.getByRole('group', { name: line.name }));
  expect(stepper.getByRole('button', { name: 'Giảm' })).toBeDisabled();
  await userEvent.click(stepper.getByRole('button', { name: 'Thêm' }));
  expect(change).toHaveBeenCalledWith(3);
});

it('reports zero for removal of an unsent line', async () => {
  const change = vi.fn();
  const { rerender } = render(<OrderLine {...line} qty={1} onQtyChange={change} />);
  await userEvent.click(screen.getByRole('button', { name: 'Giảm' }));
  expect(change).toHaveBeenCalledWith(0);
  rerender(<OrderLine {...line} qty={0} />);
  expect(screen.getByText('0 đ')).toBeVisible();
});

it('keeps the quantity consistent with the total above the default stepper limit', () => {
  render(<OrderLine {...line} qty={1000} />);
  expect(screen.getByText('1000')).toBeVisible();
  expect(screen.getByText('35.000.000 đ')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Thêm' })).toBeDisabled();
});

it.each([-1, 0.5, Number.MAX_SAFE_INTEGER])(
  'rejects an invalid or unsafe line for quantity %s',
  (qty) => {
    expect(() => render(<OrderLine {...line} qty={qty} />)).toThrow();
  },
);
