import type { AttributeDefinition } from '@shopflow/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { t } from '@/i18n';

import { AttributesForm } from './attributes-test-harness';
import { definition } from './definition.fixture';

function setup(
  definitions: AttributeDefinition[],
  initialValues: Record<string, unknown> = {},
  submitting = false,
) {
  const onSubmit = vi.fn();
  render(<AttributesForm {...{ definitions, initialValues, submitting, onSubmit }} />);
  return {
    user: userEvent.setup(),
    onSubmit,
    save: screen.getByRole('button', { name: t('catalog.save') }),
  };
}

it('when required text is missing then blur shows an error and submit is blocked', async () => {
  const { user, onSubmit, save } = setup([definition('title', { required: true })]);
  const input = screen.getByRole('textbox', { name: /title/ });
  await user.click(input);
  await user.tab();
  expect(await screen.findByText(t('catalog.invalid'))).toBeVisible();
  expect(input).toHaveAccessibleDescription(t('catalog.invalid'));
  expect(input).toHaveAttribute('aria-invalid', 'true');
  await user.click(save);
  expect(onSubmit).not.toHaveBeenCalled();
});

it('when valid attributes are submitted then values have contract types', async () => {
  const { user, onSubmit, save } = setup([
    definition('size', { dataType: 'enum', options: [{ value: 'large', label: 'L' }] }),
    definition('qty', { dataType: 'number' }),
    definition('flag', { dataType: 'boolean' }),
    definition('day', { dataType: 'date' }),
  ]);
  await user.click(screen.getByRole('combobox'));
  await user.click(screen.getByRole('option', { name: 'L' }));
  await user.type(screen.getByRole('spinbutton'), '12');
  await user.click(screen.getByRole('checkbox'));
  fireEvent.change(screen.getByLabelText('day'), { target: { value: '2026-01-01' } });
  await user.click(save);
  await waitFor(() => {
    expect(onSubmit).toHaveBeenCalledWith({
      size: 'large',
      qty: 12,
      flag: true,
      day: '2026-01-01',
    });
  });
});

it('when optional fields are empty then their keys are omitted', async () => {
  const { user, onSubmit, save } = setup(
    [
      definition('note'),
      definition('qty', { dataType: 'number' }),
      definition('flag', { dataType: 'boolean' }),
    ],
    { qty: 3 },
  );
  await user.clear(screen.getByRole('spinbutton'));
  await user.click(save);
  await waitFor(() => {
    expect(onSubmit.mock.calls[0]?.[0]).toStrictEqual({});
  });
});

it('when attributes are retired then only stored values appear read-only and are preserved', async () => {
  const { user, onSubmit, save } = setup(
    [definition('old', { deprecated: true }), definition('hidden', { deprecated: true })],
    { old: 'abc' },
  );
  expect(screen.queryByLabelText('hidden')).toBeNull();
  const input = screen.getByLabelText('old');
  expect(input).toHaveAttribute('readonly');
  expect(input).toHaveAccessibleDescription(t('catalog.retired'));
  await user.click(save);
  await waitFor(() => {
    expect(onSubmit).toHaveBeenCalledWith({ old: 'abc' });
  });
});

it('when submitting then save is disabled', () => {
  expect(setup([definition('note')], {}, true).save).toBeDisabled();
});

const COLORS = [
  { value: 'red', label: 'Đỏ' },
  { value: 'blue', label: 'Xanh' },
];

it('submits normalized long text, integer money, multiple options, URL and internal image path', async () => {
  const { user, onSubmit, save } = setup(
    [
      definition('note', { dataType: 'text' }),
      definition('fee', { dataType: 'money' }),
      definition('colors', { dataType: 'multiselect', required: true, options: COLORS }),
      definition('link', { dataType: 'url' }),
      definition('photo', { dataType: 'image' }),
    ],
    { colors: ['red'] },
  );
  const note = screen.getByRole('textbox', { name: 'note' });
  expect(note.tagName).toBe('TEXTAREA');
  await user.type(note, '  First{enter}Second  ');
  const fee = screen.getByRole('spinbutton', { name: 'fee' });
  expect(fee).toHaveAttribute('step', '1');
  expect(fee).toHaveAttribute('min', '0');
  expect(screen.getByText(t('catalog.vnd'))).toBeVisible();
  await user.type(fee, '0');
  expect(screen.getByRole('checkbox', { name: 'Đỏ' })).toBeChecked();
  await user.click(screen.getByRole('checkbox', { name: 'Xanh' }));
  const link = screen.getByRole('textbox', { name: 'link' });
  expect(link).toHaveAttribute('type', 'url');
  await user.type(link, 'https://example.com');
  await user.type(screen.getByRole('textbox', { name: 'photo' }), '/demo/item.webp');
  expect(screen.getByRole('img', { name: 'photo' })).toHaveAttribute('src', '/demo/item.webp');
  await user.click(save);
  await waitFor(() => {
    expect(onSubmit).toHaveBeenCalledWith({
      note: 'First\nSecond',
      fee: 0,
      colors: ['red', 'blue'],
      link: 'https://example.com',
      photo: '/demo/item.webp',
    });
  });
});

it('blocks fractional money and an invalid image that has no preview', async () => {
  const { user, onSubmit, save } = setup(
    [definition('fee', { dataType: 'money' }), definition('photo', { dataType: 'image' })],
    { fee: 1.5, photo: '//example.com/image.webp' },
  );
  expect(screen.queryByRole('img')).toBeNull();
  await user.click(save);
  expect(await screen.findAllByText(t('catalog.invalid'))).toHaveLength(2);
  expect(onSubmit).not.toHaveBeenCalled();
});

it('omits cleared optional selections and keeps a retired selection read-only', async () => {
  const { user, onSubmit, save } = setup(
    [
      definition('colors', { dataType: 'multiselect', options: COLORS }),
      definition('old', {
        dataType: 'multiselect',
        deprecated: true,
        options: [{ value: 'gold', label: 'Vàng' }],
      }),
    ],
    { colors: ['red'], old: ['gold'] },
  );
  await user.click(screen.getByRole('checkbox', { name: 'Đỏ' }));
  expect(screen.getByRole('checkbox', { name: 'Vàng' })).toBeDisabled();
  await user.click(save);
  await waitFor(() => {
    expect(onSubmit).toHaveBeenCalledWith({ old: ['gold'] });
  });
});
