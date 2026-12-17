import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';

import { Tabs } from './Tabs';
it('Tabs moves focus and selects the linked panel', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <Tabs
      label="Info"
      items={[
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B', disabled: true },
        { id: 'c', label: 'C', count: 0, content: 'Details' },
      ]}
      onChange={change}
    />,
  );
  await user.tab();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { selected: true, name: 'C 0' })).toHaveFocus();
  expect(screen.getByRole('tabpanel')).toHaveTextContent('Details');
  expect(change).toHaveBeenCalledWith('c');
});
