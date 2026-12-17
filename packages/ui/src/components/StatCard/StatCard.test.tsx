import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { StatCard } from '@/index';

it('shows the comparison only when a delta is supplied', () => {
  const { rerender } = render(
    <StatCard label="Số đơn" value={186} delta="+2" trend="up" deltaLabel="so với hôm qua" />,
  );
  const card = screen.getByRole('group', { name: 'Số đơn' });
  expect(card).toHaveTextContent('186');
  expect(card).toHaveTextContent('+2');
  expect(card).toHaveTextContent('so với hôm qua');
  rerender(<StatCard label="Số đơn" value={0} deltaLabel="so với hôm qua" />);
  expect(card).toHaveTextContent('0');
  expect(card).not.toHaveTextContent('so với hôm qua');
});

it('colours the delta from the trend prop, not from the text', () => {
  render(<StatCard label="Doanh thu" value="1,2 tr" delta={'\u22125%'} trend="down" />);
  expect(screen.getByText('\u22125%')).toHaveClass('sf-tone-danger');
  expect(screen.queryByRole('region')).not.toBeInTheDocument();
});
