import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';

import { Checkbox } from './Checkbox';
it('Checkbox toggles by keyboard unless disabled', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const view = render(<Checkbox label="Show" onChange={change} />);
  await user.tab();
  await user.keyboard(' ');
  const input = screen.getByRole('checkbox', { name: 'Show' });
  expect(input).toBeChecked();
  view.rerender(<Checkbox label="Show" disabled onChange={change} />);
  await user.click(input);
  expect(change).toHaveBeenCalledOnce();
  expect(input).toBeChecked();
});
