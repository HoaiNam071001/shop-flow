import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button, buttonClassName } from './Button';

describe('Button', () => {
  it('calls onClick when pressed', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Thanh toán</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Thanh toán' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is disabled and marked busy while loading', () => {
    render(<Button loading>Đang lưu</Button>);
    const button = screen.getByRole('button', { name: 'Đang lưu' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('defaults to type="button" so it never submits a form by accident', () => {
    render(<Button>Lưu</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });
});

it('when a link must look like a button then buttonClassName gives the same classes', () => {
  render(
    <a href="#/new" className={buttonClassName({ variant: 'primary', size: 'sm' })}>
      Thêm
    </a>,
  );
  render(
    <Button variant="primary" size="sm">
      Thêm
    </Button>,
  );
  expect(screen.getByRole('link', { name: 'Thêm' }).className).toBe(
    screen.getByRole('button', { name: 'Thêm' }).className,
  );
});
