import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Modal } from './Modal';

function renderModal(onClose = vi.fn()) {
  render(
    <Modal open title="Hủy món đã gửi bếp?" closeLabel="Đóng" onClose={onClose}>
      Nội dung
    </Modal>,
  );
  return onClose;
}

describe('Modal', () => {
  it('renders an accessible dialog named by its title and takes focus', () => {
    renderModal();
    const dialog = screen.getByRole('dialog', { name: 'Hủy món đã gửi bếp?' });
    expect(dialog).toHaveFocus();
  });

  it('closes on Escape', async () => {
    const onClose = renderModal();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps Tab and Shift+Tab inside the dialog', async () => {
    renderModal();
    const close = screen.getByRole('button', { name: 'Đóng' });
    await userEvent.tab();
    expect(close).toHaveFocus();
    await userEvent.tab();
    expect(close).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(close).toHaveFocus();
  });

  it('closes with the close button', async () => {
    const onClose = renderModal();
    await userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('returns focus to the trigger when closed', () => {
    const { rerender } = render(<button type="button">Mở</button>);
    const trigger = screen.getByRole('button', { name: 'Mở' });
    trigger.focus();
    const dialog = (open: boolean) => (
      <>
        <button type="button">Mở</button>
        <Modal open={open} title="Xác nhận" closeLabel="Đóng" onClose={vi.fn()} />
      </>
    );
    rerender(dialog(true));
    expect(screen.getByRole('dialog')).toHaveFocus();
    rerender(dialog(false));
    expect(screen.getByRole('button', { name: 'Mở' })).toHaveFocus();
  });

  it('renders nothing when closed', () => {
    render(<Modal open={false} title="X" closeLabel="Đóng" onClose={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
