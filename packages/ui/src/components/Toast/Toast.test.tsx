import { render, screen, act, fireEvent } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Toast, Button } from '@/index';

it('announces without stealing focus and restores focus on Escape', async () => {
  const onClose = vi.fn();
  render(
    <>
      <Button>Lưu</Button>
      <Toast title="Đã lưu" closeLabel="Đóng" onClose={onClose} action={<Button>Xem</Button>} />
    </>,
  );
  const origin = screen.getByRole('button', { name: 'Lưu' });
  expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  await userEvent.tab();
  expect(origin).toHaveFocus();
  await userEvent.tab();
  expect(screen.getByRole('button', { name: 'Xem' })).toHaveFocus();
  await userEvent.tab();
  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledOnce();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(origin).toHaveFocus();
});

it('pauses on hover or focus and keeps errors until dismissed', () => {
  vi.useFakeTimers();
  try {
    const onClose = vi.fn();
    render(
      <>
        <Toast title="Đã lưu" closeLabel="Đóng" onClose={onClose} />
        <Toast title="Lỗi" tone="danger" closeLabel="Ẩn" />
      </>,
    );
    const status = screen.getByRole('status');
    fireEvent.mouseEnter(status);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(status).toBeInTheDocument();
    fireEvent.mouseLeave(status);
    const close = screen.getByRole('button', { name: 'Đóng' });
    fireEvent.focus(close);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(status).toBeInTheDocument();
    fireEvent.blur(close);
    act(() => {
      vi.advanceTimersByTime(3999);
    });
    expect(onClose).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onClose).toHaveBeenCalledOnce();
    expect(status).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
    fireEvent.click(screen.getByRole('button', { name: 'Ẩn' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});

it('handles Escape from outside without moving focus or dismissing the entire stack', async () => {
  render(
    <>
      <Button>Lưu</Button>
      <Toast title="Đã lưu" closeLabel="Đóng" />
      <Toast title="Lỗi" tone="danger" closeLabel="Ẩn" />
    </>,
  );
  await userEvent.tab();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Lưu' })).toHaveFocus();
});
