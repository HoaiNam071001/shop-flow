import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { Toolbar, Button, IconButton } from '@/index';

it('keeps actions in keyboard order', async () => {
  render(
    <Toolbar
      title="Sản phẩm"
      leading={<IconButton label="Quay lại" icon="chevron-left" />}
      trailing={<Button>Thêm</Button>}
    >
      <input aria-label="Tìm" />
    </Toolbar>,
  );
  expect(screen.getByRole('banner')).toHaveTextContent('Sản phẩm');
  await userEvent.tab();
  expect(screen.getByRole('button', { name: 'Quay lại' })).toHaveFocus();
  await userEvent.tab();
  expect(screen.getByRole('textbox')).toHaveFocus();
  await userEvent.tab();
  expect(screen.getByRole('button', { name: 'Thêm' })).toHaveFocus();
});

it('when a heading level is given then the title is a page heading', () => {
  render(<Toolbar title="Sản phẩm" titleAs="h1" />);
  expect(screen.getByRole('heading', { level: 1, name: 'Sản phẩm' })).toBeVisible();
});
