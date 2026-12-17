import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';

import { Stepper } from './Stepper';
it('Stepper limits changes and locks decreases', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <Stepper
      label="Qty"
      incrementLabel="Add"
      decrementLabel="Remove"
      decDisabled
      max={1}
      onChange={change}
    />,
  );
  await user.tab();
  await user.keyboard('{Enter}');
  expect(change).toHaveBeenCalledWith(1);
  expect(screen.getByLabelText('Add')).toBeDisabled();
  expect(screen.getByLabelText('Remove')).toBeDisabled();
});
