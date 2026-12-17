import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { NumericKeypad } from '@/index';

const labels = {
  label: 'Bàn phím số',
  backspaceLabel: 'Xóa một số',
  digitLabel: (key: string) => (key === '000' ? 'Ba số không' : key),
};

it('emits quick amounts, triple zero and backspace with named controls', async () => {
  const user = userEvent.setup();
  const onInput = vi.fn();
  render(<NumericKeypad {...labels} quick={[150000, 150000]} onInput={onInput} />);
  const pad = within(screen.getByRole('group', { name: labels.label }));
  await user.click(pad.getByRole('button', { name: '150.000 đ' }));
  await user.click(pad.getByRole('button', { name: 'Ba số không' }));
  await user.click(pad.getByRole('button', { name: labels.backspaceLabel }));
  expect(onInput.mock.calls).toEqual([
    [{ type: 'amount', amount: 150000 }],
    [{ type: 'digits', digits: '000' }],
    [{ type: 'backspace' }],
  ]);
});

it('scopes keyboard input to the keypad and confirms exactly once', async () => {
  const user = userEvent.setup();
  const onInput = vi.fn();
  const onEnter = vi.fn();
  render(<NumericKeypad {...labels} onInput={onInput} onEnter={onEnter} />);
  await user.keyboard('1');
  await user.tab();
  expect(screen.getByRole('button', { name: '1' })).toHaveFocus();
  await user.keyboard('90{Backspace}{Control>}2{/Control}{Enter}');
  expect(onInput.mock.calls).toEqual([
    [{ type: 'digits', digits: '9' }],
    [{ type: 'digits', digits: '0' }],
    [{ type: 'backspace' }],
  ]);
  expect(onEnter).toHaveBeenCalledOnce();
});

it('keeps native Enter activation without a confirmation handler', async () => {
  const user = userEvent.setup();
  const onInput = vi.fn();
  render(<NumericKeypad {...labels} onInput={onInput} />);
  await user.tab();
  await user.keyboard('{Enter}');
  expect(onInput.mock.calls).toEqual([[{ type: 'digits', digits: '1' }]]);
});
