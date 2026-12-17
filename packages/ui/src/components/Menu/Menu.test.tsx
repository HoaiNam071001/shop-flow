import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Menu } from '@/index';

it('moves focus without activating, skips dividers and returns focus after selection', async () => {
  const onSelect = vi.fn();
  render(
    <Menu
      label="Thao tác"
      items={[
        { label: 'In', icon: 'print', shortcut: 'P' },
        { divider: true },
        { label: 'Xóa', danger: true, onSelect },
      ]}
    />,
  );
  const trigger = screen.getByRole('button');
  await userEvent.tab();
  await userEvent.keyboard('{ArrowUp}');
  expect(trigger).toHaveAttribute('aria-controls', screen.getByRole('menu').id);
  expect(screen.getByRole('separator')).toBeInTheDocument();
  const last = screen.getByRole('menuitem', { name: 'Xóa' });
  expect(last).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getByRole('menuitem', { name: /In/ })).toHaveFocus();
  await userEvent.keyboard('{End}');
  expect(last).toHaveFocus();
  expect(onSelect).not.toHaveBeenCalled();
  await userEvent.keyboard('{Enter}');
  expect(onSelect).toHaveBeenCalledOnce();
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(trigger);
  await userEvent.click(document.body);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

it('lets Tab leave the menu for the next control', async () => {
  render(
    <>
      <Menu label="Menu" items={[{ label: 'In' }]} />
      <button type="button">Sau</button>
    </>,
  );
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('menuitem')).toHaveFocus();
  await userEvent.tab();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Sau' })).toHaveFocus();
});
