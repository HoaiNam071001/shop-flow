import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';

import { Textarea } from './Textarea';
it('Textarea links errors and accepts input', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<Textarea label="Name" error="Required" onChange={change} />);
  const input = screen.getByLabelText('Name');
  expect(input).toHaveAccessibleDescription('Required');
  expect(input).toBeInvalid();
  await user.type(input, 'b');
  expect(input).toHaveValue('b');
  expect(change).toHaveBeenCalledOnce();
});
