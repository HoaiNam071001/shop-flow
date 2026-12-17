import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ProductTile } from '@/index';

it('names the entire button from the visible product details', async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  render(
    <ProductTile
      name="Cà phê sữa"
      note="Size M"
      category="green"
      price={35000}
      onClick={onClick}
    />,
  );
  const tile = screen.getByRole('button', { name: 'Cà phê sữa Size M 35.000 đ' });
  // Initials use the shared rule: first and last word.
  expect(tile).toHaveTextContent('CS');
  await user.tab();
  expect(tile).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(onClick).toHaveBeenCalledOnce();
});

it('shows the supplied out-of-stock label and blocks activation', async () => {
  const onClick = vi.fn();
  render(
    <ProductTile name="Trà" initials="TC" price={0} out outLabel="Tạm hết" onClick={onClick} />,
  );
  const tile = screen.getByRole('button', { name: 'Trà 0 đ Tạm hết' });
  expect(tile).toHaveAttribute('aria-disabled', 'true');
  tile.focus();
  expect(tile).toHaveFocus();
  expect(tile).toHaveTextContent('TC');
  await userEvent.click(tile);
  expect(onClick).not.toHaveBeenCalled();
});
