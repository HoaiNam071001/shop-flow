import type { AttributeDefinition } from '@shopflow/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { t } from '@/i18n';

import { AttributesForm } from './AttributesForm';
import { definition } from './definition.fixture';

function setup(
  definitions: AttributeDefinition[],
  initialValues: Record<string, unknown> = {},
  submitting = false,
) {
  const onSubmit = vi.fn();
  render(<AttributesForm {...{ definitions, initialValues, submitting, onSubmit }} />);
  return { user: userEvent.setup(), onSubmit, save: screen.getByRole('button') };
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
  await user.selectOptions(screen.getByRole('combobox'), 'large');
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
