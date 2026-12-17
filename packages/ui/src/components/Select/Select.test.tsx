import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';

import { Select } from './Select';
it('Select links errors and accepts input', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <Select
      label="Name"
      error="Required"
      onChange={change}
      options={[
        { label: 'A', value: 'a' },
        { label: 'B', value: 'b' },
      ]}
    />,
  );
  const input = screen.getByLabelText('Name');
  expect(input).toHaveAccessibleDescription('Required');
  expect(input).toBeInvalid();
  await user.selectOptions(input, 'b');
  expect(input).toHaveValue('b');
  expect(change).toHaveBeenCalledOnce();
});
