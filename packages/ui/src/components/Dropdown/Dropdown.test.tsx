import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { expect, it, vi } from 'vitest';

import { Dropdown } from './Dropdown';

const options = [
  { label: 'Phục vụ', value: 'waiter' },
  { label: 'Thu ngân', value: 'cashier', disabled: true },
  { label: 'Thủ kho', value: 'stock' },
];

function Harness({ error }: { error?: string }): ReactNode {
  const [value, setValue] = useState('waiter');
  return (
    <Dropdown label="Role" options={options} value={value} onChange={setValue} error={error} />
  );
}

it('Dropdown opens on click, picks an option and closes', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  const box = screen.getByRole('combobox', { name: /Role/ });
  expect(box).toHaveTextContent('Phục vụ');
  await user.click(box);
  await user.click(screen.getByRole('option', { name: 'Thủ kho' }));
  expect(box).toHaveTextContent('Thủ kho');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

it('Dropdown is keyboard operable and skips disabled options', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.tab();
  await user.keyboard('{ArrowDown}{ArrowDown}');
  expect(screen.getByRole('listbox')).toBeVisible();
  expect(screen.getByRole('option', { name: 'Thủ kho' })).toHaveClass('is-active');
  await user.keyboard('{Enter}');
  expect(screen.getByRole('combobox')).toHaveTextContent('Thủ kho');
  await user.keyboard('{ArrowDown}{Escape}');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

it('Dropdown links its error to the button', () => {
  render(<Harness error="Chọn role" />);
  const box = screen.getByRole('combobox');
  expect(box).toHaveAccessibleDescription('Chọn role');
  expect(box).toBeInvalid();
});

it('opens the management item from the keyboard without changing the selection', async () => {
  const user = userEvent.setup();
  const open = vi.spyOn(window, 'open').mockReturnValue(null);
  const change = vi.fn();
  render(
    <Dropdown
      label="Role"
      hideLabel
      options={options}
      value="waiter"
      onChange={change}
      manage={{ href: '#/roles', label: 'Manage roles' }}
    />,
  );
  try {
    const box = screen.getByRole('combobox');
    await user.tab();
    await user.keyboard('{ArrowDown}{End}');
    expect(screen.getByRole('option', { name: 'Manage roles' })).toHaveClass('is-active');
    await user.keyboard('{Enter}');
    expect(open).toHaveBeenCalledWith('#/roles', '_blank', 'noopener,noreferrer');
    expect(change).not.toHaveBeenCalled();
    expect(box).toHaveTextContent('Phục vụ');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  } finally {
    open.mockRestore();
  }
});

it('puts a settings link beside a visible label', () => {
  render(
    <Dropdown
      label="Role"
      options={options}
      value="waiter"
      onChange={vi.fn()}
      manage={{ href: '#/roles', label: 'Manage roles' }}
    />,
  );
  expect(screen.getByRole('link', { name: 'Manage roles' })).toHaveAttribute('target', '_blank');
});
