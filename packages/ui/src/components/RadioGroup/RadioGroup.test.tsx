import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { RadioGroup } from '@/index';

const options = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B', disabled: true },
  { value: 'c', label: 'C' },
];

it('starts unselected, skips disabled choices and wraps a single tab stop', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<RadioGroup label="Chọn" options={options} onChange={change} />);
  const group = within(screen.getByRole('radiogroup', { name: 'Chọn' }));
  const first = group.getByRole('radio', { name: 'A' });
  const last = group.getByRole('radio', { name: 'C' });
  expect(group.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
  expect(group.getByRole('radio', { name: 'B' })).toBeDisabled();
  await user.tab();
  expect(first).toHaveFocus();
  await user.keyboard('{ArrowDown}');
  expect(last).toHaveFocus();
  expect(last).toBeChecked();
  expect(last).toHaveAttribute('tabindex', '0');
  expect(first).toHaveAttribute('tabindex', '-1');
  await user.keyboard('{ArrowRight}');
  expect(first).toHaveFocus();
  expect(first).toBeChecked();
  expect(change.mock.calls).toEqual([['c'], ['a']]);
});

it('provides the native form value and respects controlled selection', async () => {
  const change = vi.fn();
  render(
    <form aria-label="Form">
      <RadioGroup name="choice" label="Chọn" options={options} value="c" onChange={change} />
    </form>,
  );
  await userEvent.click(screen.getByRole('radio', { name: 'A' }));
  expect(change).toHaveBeenCalledWith('a');
  expect(screen.getByRole('form')).toHaveFormValues({ choice: 'c' });
});
