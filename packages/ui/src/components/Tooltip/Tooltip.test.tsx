import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { Tooltip, IconButton } from '@/index';

it('describes a focused or hovered trigger and dismisses without moving focus', async () => {
  render(
    <>
      <span id="extra">Đơn</span>
      <Tooltip label="Phím tắt">
        <IconButton label="In" icon="print" aria-describedby="extra" />
      </Tooltip>
    </>,
  );
  const trigger = screen.getByRole('button');
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  await userEvent.tab();
  expect(screen.getByRole('tooltip')).toHaveTextContent('Phím tắt');
  expect(trigger).toHaveAccessibleDescription('Đơn Phím tắt');
  await userEvent.keyboard('{Escape}');
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAccessibleDescription('Đơn');
  await userEvent.tab();
  await userEvent.hover(trigger);
  expect(screen.getByRole('tooltip')).toBeVisible();
  await userEvent.unhover(trigger);
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
});
