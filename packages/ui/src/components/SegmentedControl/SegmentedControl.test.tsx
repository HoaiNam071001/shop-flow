import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';

import { SegmentedControl } from './SegmentedControl';
it('SegmentedControl wraps through enabled choices', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <SegmentedControl
      label="View"
      options={[
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
        { value: 'c', label: 'C', disabled: true },
      ]}
      onChange={change}
    />,
  );
  await user.tab();
  await user.keyboard('{ArrowLeft}');
  expect(screen.getByRole('radio', { checked: true, name: 'B' })).toHaveFocus();
  expect(change).toHaveBeenCalledWith('b');
});
