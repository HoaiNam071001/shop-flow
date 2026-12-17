import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TextField } from './TextField';

describe('TextField', () => {
  it('links the label to the input', () => {
    render(<TextField label="Tên món" />);
    expect(screen.getByLabelText('Tên món')).toBeInTheDocument();
  });

  it('shows the hint and describes the input with it', () => {
    render(<TextField label="Giá bán" hint="Nhập số nguyên" />);
    expect(screen.getByLabelText('Giá bán')).toHaveAccessibleDescription('Nhập số nguyên');
  });

  it('replaces the hint with the error and marks the input invalid', () => {
    render(<TextField label="Mã SKU" hint="Duy nhất" error="Mã SKU đã tồn tại." />);
    const input = screen.getByLabelText('Mã SKU');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Mã SKU đã tồn tại.');
    expect(screen.queryByText('Duy nhất')).not.toBeInTheDocument();
  });
});
