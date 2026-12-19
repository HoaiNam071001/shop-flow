import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { t, tf } from '@/i18n';

import {
  DRINKS,
  FIXTURE,
  FOOD,
  MILK_TEA,
  TEA,
  mount,
  openDialog,
  row,
} from './categories-test-support';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('when a category has descendants then the table shows their total and expands the branch', async () => {
  mount(() => Response.json(FIXTURE));
  const user = userEvent.setup();
  const name = tf('categories.toggleBranch', { name: TEA.name });
  const caret = await screen.findByRole('button', { name });

  expect(within(row(DRINKS.name)).getByRole('cell', { name: '10' })).toBeVisible();
  expect(row(DRINKS.name).compareDocumentPosition(row(TEA.name))).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(caret).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('button', { name: MILK_TEA.name })).not.toBeInTheDocument();

  await user.click(caret);
  expect(caret).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: MILK_TEA.name })).toBeVisible();
  await user.click(screen.getByRole('button', { name: t('categories.collapse') }));
  expect(screen.queryByRole('button', { name: TEA.name })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: t('categories.expand') }));
  expect(screen.getByRole('button', { name: MILK_TEA.name })).toBeVisible();
});

it('when searching without accents and filtering then branches open and matching ancestors stay', async () => {
  mount(() => Response.json(FIXTURE));
  const user = userEvent.setup();
  await screen.findByRole('button', { name: DRINKS.name });
  const search = screen.getByRole('searchbox', { name: t('categories.search') });

  await user.type(search, 'Tra sua');
  expect(await screen.findByRole('button', { name: MILK_TEA.name })).toBeVisible();
  expect(screen.getByRole('button', { name: TEA.name })).toBeVisible();
  expect(screen.queryByRole('button', { name: FOOD.name })).not.toBeInTheDocument();
  expect(row(DRINKS.name)).toHaveAttribute('draggable', 'false');
  expect(screen.getByText(tf('categories.count', { count: FIXTURE.length }))).toBeVisible();

  await user.click(screen.getByRole('radio', { name: t('categories.off') }));
  expect(await screen.findByText(t('categories.noResults'))).toBeVisible();
  await user.clear(search);
  expect(await screen.findByRole('button', { name: TEA.name })).toBeVisible();
  expect(screen.getByRole('button', { name: DRINKS.name })).toBeVisible();
  expect(screen.queryByRole('button', { name: MILK_TEA.name })).not.toBeInTheDocument();
  expect(row(DRINKS.name)).toHaveAttribute('draggable', 'false');

  await user.click(screen.getByRole('radio', { name: t('categories.all') }));
  await waitFor(() => {
    expect(row(DRINKS.name)).toHaveAttribute('draggable', 'true');
  });
});

it('when loading fails then retry can show the empty state', async () => {
  const respond = vi
    .fn<() => Response>()
    .mockReturnValueOnce(new Response(null, { status: 500 }))
    .mockReturnValue(Response.json([]));
  mount(respond);

  expect(screen.getByRole('status', { name: t('categories.loading') })).toBeVisible();
  expect(await screen.findByRole('alert')).toHaveTextContent(t('categories.loadError'));
  await userEvent.click(screen.getByRole('button', { name: t('error.retry') }));
  expect(await screen.findByText(t('categories.empty'))).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('when catalog.manage is absent then the category dialog is read-only', async () => {
  mount(() => Response.json(FIXTURE), false);
  await screen.findByRole('button', { name: DRINKS.name });

  expect(screen.queryByRole('button', { name: t('categories.add') })).not.toBeInTheDocument();
  expect(row(DRINKS.name)).toHaveAttribute('draggable', 'false');
  expect(
    screen.queryByRole('button', { name: tf('categories.moveUp', { name: DRINKS.name }) }),
  ).not.toBeInTheDocument();

  const dialog = await openDialog(DRINKS.name);
  expect(dialog.getByRole('heading', { name: t('categories.view') })).toBeVisible();
  expect(dialog.getByLabelText(t('categories.name'))).toBeDisabled();
  expect(dialog.getByLabelText(t('categories.parent'))).toBeDisabled();
  expect(dialog.queryByRole('button', { name: t('categories.save') })).not.toBeInTheDocument();
});
