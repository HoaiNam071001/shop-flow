import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Kbd } from '@/index';

it('marks up the supplied shortcut as keyboard input', () => {
  render(<Kbd>⌘K</Kbd>);
  expect(screen.getByText('⌘K', { selector: 'kbd' })).toBeVisible();
});
