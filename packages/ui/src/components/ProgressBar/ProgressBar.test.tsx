import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { ProgressBar } from '@/index';

it.each([
  [64, 64],
  [-2, 0],
  [125, 100],
  [NaN, 0],
])('bounds the displayed and accessible value for %s', (value, expected) => {
  render(<ProgressBar label="Kiểm kê" value={value} tone="warning" />);
  expect(
    screen.getByRole('progressbar', {
      name: 'Kiểm kê',
      value: { min: 0, max: 100, now: expected },
    }),
  ).toBeVisible();
  expect(screen.getByText(`${String(expected)}%`)).toBeVisible();
});
