import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';

import { Switch } from './Switch';
it('Switch toggles by keyboard unless disabled', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const view = render(<Switch label="Show" onChange={change} />);
  await user.tab();
  await user.keyboard(' ');
  const input = screen.getByRole('switch', { name: 'Show' });
  expect(input).toBeChecked();
  view.rerender(<Switch label="Show" disabled onChange={change} />);
  await user.click(input);
  expect(change).toHaveBeenCalledExactlyOnceWith(true);
});
