import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ButtonGroup, Button } from '@/index';

it('groups independent actions without changing their tab order', async () => {
  const user = userEvent.setup();
  const download = vi.fn();
  render(
    <ButtonGroup label="Xuất dữ liệu">
      <Button>In</Button>
      <Button onClick={download}>PDF</Button>
    </ButtonGroup>,
  );
  const group = within(screen.getByRole('group', { name: 'Xuất dữ liệu' }));
  await user.tab();
  expect(group.getByRole('button', { name: 'In' })).toHaveFocus();
  await user.tab();
  expect(group.getByRole('button', { name: 'PDF' })).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(download).toHaveBeenCalledOnce();
});
