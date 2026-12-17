import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Alert, Button } from '@/index';

it('reserves urgent announcements for danger and keeps the action operable', async () => {
  const retry = vi.fn();
  const { rerender } = render(<Alert>Đã kết nối</Alert>);
  expect(screen.getByRole('status')).toHaveTextContent('Đã kết nối');
  rerender(
    <Alert tone="danger" title="Lỗi" action={<Button onClick={retry}>Thử lại</Button>}>
      Mất kết nối
    </Alert>,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Mất kết nối');
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(retry).toHaveBeenCalledOnce();
});
