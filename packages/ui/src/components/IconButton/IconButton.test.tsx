import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';

import { IconButton } from './IconButton';
it('IconButton handles Enter and respects disabled', async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  const props = { label: 'Add', icon: 'plus', onClick } as const;
  const view = render(<IconButton {...props} />);
  await user.tab();
  await user.keyboard('{Enter}');
  view.rerender(<IconButton {...props} disabled />);
  await user.click(screen.getByRole('button', { name: 'Add' }));
  expect(screen.getByTitle('Add')).toBeDisabled();
  expect(onClick).toHaveBeenCalledTimes(1);
});
