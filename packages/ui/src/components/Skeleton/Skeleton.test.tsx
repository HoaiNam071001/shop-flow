import { render } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Skeleton } from '@/index';

it('reserves the requested space without announcing decorative content', () => {
  const height = 10;
  const { container } = render(<Skeleton width="60%" height={height} round />);
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  expect(container.firstElementChild).toHaveStyle({ width: '60%', height: `${String(height)}px` });
});
