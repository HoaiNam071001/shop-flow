import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Sheet, Button, Menu } from '@/index';

it('contains focus, handles Escape after nested menus and restores the opener', async () => {
  const onClose = vi.fn();
  const view = (open: boolean) => (
    <>
      <Button>Mở</Button>
      <Sheet
        open={open}
        title="Lọc"
        onClose={onClose}
        closeLabel="Đóng"
        footer={<Button>Áp dụng</Button>}
      >
        <Menu label="Tùy chọn" items={[{ label: 'Tất cả' }]} />
      </Sheet>
    </>
  );
  const { rerender } = render(view(false));
  const opener = screen.getByRole('button');
  opener.focus();
  rerender(view(true));
  expect(screen.getByRole('dialog', { name: 'Lọc' })).toHaveFocus();
  await userEvent.tab({ shift: true });
  expect(screen.getByRole('button', { name: 'Áp dụng' })).toHaveFocus();
  await userEvent.tab();
  expect(screen.getByRole('button', { name: 'Đóng' })).toHaveFocus();
  await userEvent.tab();
  await userEvent.keyboard('{Enter}{Escape}');
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Tùy chọn' })).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledOnce();
  rerender(view(false));
  expect(opener).toHaveFocus();
});
