import { render, screen } from '@testing-library/react';
import { it, expect } from 'vitest';

import { Icon } from './Icon';
it('Icon exposes only meaningful icons', () => {
  render(
    <>
      <Icon name="dots" />
      <Icon name="moon" label="Night" size={22} />
    </>,
  );
  expect(screen.getAllByRole('img')).toHaveLength(1);
  expect(screen.getByRole('img', { name: 'Night' })).toHaveAttribute('width', '22');
});
