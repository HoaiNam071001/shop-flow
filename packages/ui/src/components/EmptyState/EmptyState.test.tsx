import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { EmptyState, Button } from '@/index';

it('shows guidance and an actionable next step', async () => {
  const onClick = vi.fn();
  render(
    <EmptyState
      title="Chưa có món"
      description="Chọn món"
      icon="cart"
      action={<Button onClick={onClick}>Thêm món</Button>}
    />,
  );
  expect(screen.getByText('Chưa có món')).toBeVisible();
  expect(screen.getByText('Chọn món')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Thêm món' }));
  expect(onClick).toHaveBeenCalledOnce();
});
