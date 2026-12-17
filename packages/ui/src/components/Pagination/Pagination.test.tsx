import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Pagination } from '@/index';

const labels = { label: 'Phân trang', previousLabel: 'Trước', nextLabel: 'Sau' };
it('shows a bounded window and disables navigation at the ends', async () => {
  const onChange = vi.fn();
  render(<Pagination {...labels} pageCount={12} defaultPage={5} onChange={onChange} />);
  expect(screen.getAllByRole('button')).toHaveLength(7);
  await userEvent.click(screen.getByRole('button', { name: 'Sau' }));
  expect(onChange).toHaveBeenCalledWith(6);
  expect(screen.getByRole('button', { current: 'page' })).toHaveTextContent('6');
  await userEvent.click(screen.getByRole('button', { name: '12' }));
  expect(screen.getByRole('button', { name: 'Sau' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: '1' }));
  expect(screen.getByRole('button', { name: 'Trước' })).toBeDisabled();
});

it('lets the caller control the active page', async () => {
  const onChange = vi.fn();
  render(<Pagination {...labels} pageCount={8} page={4} onChange={onChange} />);
  await userEvent.click(screen.getByRole('button', { name: 'Trước' }));
  expect(onChange).toHaveBeenCalledWith(3);
  expect(screen.getByRole('button', { current: 'page' })).toHaveTextContent('4');
});
