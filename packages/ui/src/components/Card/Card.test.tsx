import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';

import { Card } from './Card';
it('Card keeps actions keyboard accessible', async () => {
  const user = userEvent.setup();
  const click = vi.fn();
  render(
    <Card title="Items" actions={<button onClick={click}>Edit</button>}>
      Body
    </Card>,
  );
  expect(screen.getByRole('heading')).toHaveTextContent('Items');
  await user.tab();
  await user.keyboard('{Enter}');
  expect(click).toHaveBeenCalledOnce();
});
