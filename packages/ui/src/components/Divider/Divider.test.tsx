import { render, screen } from '@testing-library/react';
import { it, expect } from 'vitest';

import { Divider } from './Divider';
it('Divider provides a native separator', () => {
  render(<Divider aria-label="Group" />);
  expect(screen.getByRole('separator', { name: 'Group' })).toBeInTheDocument();
});
