import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Table, type TableColumn } from '@/index';

const rows = [
  { id: 1, name: 'A', count: 10 },
  { id: 2, name: 'B', count: 2, selected: true },
];
const columns: TableColumn<(typeof rows)[number]>[] = [
  { key: 'name', label: 'Tên', render: (row) => <strong>{row.name}</strong> },
  { key: 'count', label: 'Số lượng', align: 'right', sortable: true },
];
const props = { columns, caption: 'Kho', emptyState: { title: 'Trống' } };

it('sorts numeric values, announces direction and preserves selection', async () => {
  const onSort = vi.fn();
  render(<Table {...props} rows={rows} onSort={onSort} />);
  expect(screen.getByRole('table', { name: 'Kho' })).toBeVisible();
  const header = screen.getByRole('columnheader', { name: 'Số lượng' });
  expect(header).toHaveAttribute('aria-sort', 'none');
  expect(screen.getByRole('columnheader', { name: 'Tên' })).not.toHaveAttribute('aria-sort');
  const button = screen.getByRole('button', { name: 'Số lượng' });
  await userEvent.click(button);
  expect(onSort).toHaveBeenCalledWith({ key: 'count', direction: 'ascending' });
  expect(header).toHaveAttribute('aria-sort', 'ascending');
  expect(screen.getAllByRole('row')[1]).toHaveTextContent('B2');
  expect(screen.getAllByRole('row')[1]).toHaveAttribute('aria-selected', 'true');
  await userEvent.keyboard('{Enter}');
  expect(header).toHaveAttribute('aria-sort', 'descending');
  expect(screen.getAllByRole('row')[1]).toHaveTextContent('A10');
});

it('uses placeholders only for the first load and shows the supplied empty state', () => {
  const { rerender } = render(<Table {...props} rows={[]} loading />);
  expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
  expect(screen.getAllByRole('cell')[0]?.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  expect(screen.queryByText('Trống')).not.toBeInTheDocument();
  rerender(<Table {...props} rows={rows} loading />);
  expect(screen.getByRole('cell', { name: 'A' })).toBeVisible();
  rerender(<Table {...props} rows={[]} />);
  expect(screen.getByRole('cell')).toHaveTextContent('Trống');
});

it('keeps the order provided by the server in controlled mode', async () => {
  const onSort = vi.fn();
  render(<Table {...props} rows={rows} sort={null} onSort={onSort} />);
  await userEvent.click(screen.getByRole('button', { name: 'Số lượng' }));
  expect(onSort).toHaveBeenCalledWith({ key: 'count', direction: 'ascending' });
  expect(screen.getAllByRole('row')[1]).toHaveTextContent('A10');
});
