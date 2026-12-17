import { render, screen, act, fireEvent } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Toast, ToastRegion, Button } from '@/index';

it('announces without stealing focus and restores focus on Escape', async () => {
  const onClose = vi.fn();
  render(
    <>
      <Button>Lưu</Button>
      <ToastRegion label="Thông báo">
        <Toast title="Đã lưu" closeLabel="Đóng" onClose={onClose} action={<Button>Xem</Button>} />
      </ToastRegion>
    </>,
  );
  const origin = screen.getByRole('button', { name: 'Lưu' });
  expect(screen.getByRole('region', { name: 'Thông báo' })).toHaveAttribute('aria-live', 'polite');
  await userEvent.tab();
  expect(origin).toHaveFocus();
  await userEvent.tab();
  expect(screen.getByRole('button', { name: 'Xem' })).toHaveFocus();
  await userEvent.tab();
  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledOnce();
  expect(screen.queryByText('Đã lưu')).not.toBeInTheDocument();
  expect(origin).toHaveFocus();
});

it('pauses on hover or focus and keeps errors until dismissed', () => {
  vi.useFakeTimers();
  try {
    const onClose = vi.fn();
    render(
      <ToastRegion label="Thông báo">
        <Toast title="Đã lưu" closeLabel="Đóng" onClose={onClose} />
        <Toast title="Lỗi" tone="danger" closeLabel="Ẩn" />
      </ToastRegion>,
    );
    const saved = screen.getByText('Đã lưu');
    fireEvent.mouseEnter(saved);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(saved).toBeInTheDocument();
    fireEvent.mouseLeave(saved);
    const close = screen.getByRole('button', { name: 'Đóng' });
    fireEvent.focus(close);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(saved).toBeInTheDocument();
    fireEvent.blur(close);
    act(() => {
      vi.advanceTimersByTime(3999);
    });
    expect(onClose).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onClose).toHaveBeenCalledOnce();
    expect(saved).not.toBeInTheDocument();
    expect(screen.getByText('Lỗi')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ẩn' }));
    expect(screen.queryByText('Lỗi')).not.toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});

it('ignores Escape pressed outside the toast', async () => {
  render(
    <>
      <Button>Lưu</Button>
      <ToastRegion label="Thông báo">
        <Toast title="Lỗi" tone="danger" closeLabel="Ẩn" />
      </ToastRegion>
    </>,
  );
  await userEvent.tab();
  await userEvent.keyboard('{Escape}');
  expect(screen.getByText('Lỗi')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Lưu' })).toHaveFocus();
});
