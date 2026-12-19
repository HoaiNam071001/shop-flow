import { CATEGORY_MAX_COUNT, CATEGORY_MAX_DEPTH, ERROR_CODES } from '@shopflow/contracts';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { t, tf } from '@/i18n';

import {
  DRINKS,
  FIXTURE,
  FOOD,
  TEA,
  category,
  memoryApi,
  mount,
  openDialog,
  writes,
} from './categories-test-support';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('when submitting a new category then the name is required and a valid save shows a toast', async () => {
  const request = mount(memoryApi([]));
  const dialog = await openDialog(t('categories.add'));
  const user = userEvent.setup();
  const save = dialog.getByRole('button', { name: t('categories.save') });
  const name = dialog.getByLabelText(t('categories.name'));

  await user.click(save);
  expect(await dialog.findByText(t('categories.nameRequired'))).toBeVisible();
  await user.type(name, '  Bánh ngọt  ');
  await user.click(save);

  expect(await screen.findByText(t('categories.created'))).toBeVisible();
  expect(writes(request.mock.calls)).toEqual([
    { id: '', method: 'POST', body: { name: 'Bánh ngọt', parentId: null, sort: 0 } },
  ]);
  expect(await screen.findByRole('button', { name: 'Bánh ngọt' })).toBeVisible();
});

it('when editing then saving updates the name and parent in one PATCH', async () => {
  const request = mount(memoryApi(FIXTURE));
  const dialog = await openDialog(TEA.name);
  const user = userEvent.setup();
  const input = dialog.getByLabelText(t('categories.name'));

  await user.clear(input);
  await user.type(input, 'Trà xanh');
  await user.click(dialog.getByRole('combobox', { name: new RegExp(t('categories.parent')) }));
  await user.click(screen.getByRole('option', { name: FOOD.name }));
  await user.click(dialog.getByRole('button', { name: t('categories.save') }));

  expect(await screen.findByText(t('categories.saved'))).toBeVisible();
  expect(writes(request.mock.calls)).toEqual([
    { id: TEA.id, method: 'PATCH', body: { name: 'Trà xanh', parentId: FOOD.id, isActive: false } },
  ]);
  expect(screen.getByRole('button', { name: 'Trà xanh' })).toBeVisible();
});

it('when the selected tree branch has descendants then illegal parents are disabled', async () => {
  const sweets = category(7, 'Bánh ngọt', { parentId: FOOD.id });
  const cake = category(8, 'Bánh kem', { parentId: sweets.id });
  mount(memoryApi([...FIXTURE, sweets, cake]));
  const dialog = await openDialog(DRINKS.name);
  await userEvent.click(dialog.getByRole('combobox', { name: new RegExp(t('categories.parent')) }));
  const option = (name: string): HTMLElement => screen.getByRole('option', { name });
  const disabled = 'aria-disabled';

  expect(option(DRINKS.name)).toHaveAttribute(disabled, 'true');
  expect(option('— Trà')).toHaveAttribute(disabled, 'true');
  expect(option('— — Trà sữa')).toHaveAttribute(disabled, 'true');
  expect(option('— — Bánh kem')).toHaveAttribute(disabled, 'true');
  expect(option('— Bánh ngọt')).not.toHaveAttribute(disabled, 'true');
  expect(option(t('categories.root'))).not.toHaveAttribute(disabled, 'true');
});

it.each([
  [ERROR_CODES.CATEGORY_DEPTH_EXCEEDED, tf('categories.saveDepth', { depth: CATEGORY_MAX_DEPTH })],
  [ERROR_CODES.CATEGORY_CYCLE, t('categories.saveCycle')],
  [ERROR_CODES.CATEGORY_LIMIT_REACHED, tf('categories.limit', { count: CATEGORY_MAX_COUNT })],
  [ERROR_CODES.CATEGORY_DUPLICATE_NAME, t('categories.duplicate')],
])(
  'when saving returns 409 %s then the dialog stays open with the translated error',
  async (code, message) => {
    mount((_, init) =>
      init.method === 'GET'
        ? Response.json(FIXTURE)
        : Response.json({ error: { code, message: 'internal detail' } }, { status: 409 }),
    );
    const dialog = await openDialog(TEA.name);
    await userEvent.click(dialog.getByRole('button', { name: t('categories.save') }));

    expect(await dialog.findByRole('alert')).toHaveTextContent(message);
    expect(dialog.queryByText('internal detail')).not.toBeInTheDocument();
  },
);

it('when a category is stopped and resumed then status is patched and both toasts appear', async () => {
  const request = mount(memoryApi(FIXTURE));
  const active = await openDialog(DRINKS.name);
  await userEvent.click(active.getByRole('button', { name: t('categories.off') }));
  expect(await screen.findByText(t('categories.stopped'))).toBeVisible();

  const inactive = await openDialog(DRINKS.name);
  await userEvent.click(inactive.getByRole('button', { name: t('categories.resume') }));
  expect(await screen.findByText(t('categories.resumed'))).toBeVisible();
  expect(writes(request.mock.calls)).toEqual([
    { id: DRINKS.id, method: 'PATCH', body: { isActive: false } },
    { id: DRINKS.id, method: 'PATCH', body: { isActive: true } },
  ]);
});

it('when creating inactive and the status PATCH fails then retry uses the existing category', async () => {
  const api = memoryApi([]);
  const failFirstPatch = vi.fn<() => boolean>().mockReturnValueOnce(true).mockReturnValue(false);
  const request = mount((url, init) =>
    init.method === 'PATCH' && failFirstPatch()
      ? new Response(null, { status: 500 })
      : api(url, init),
  );
  const dialog = await openDialog(t('categories.add'));
  const user = userEvent.setup();
  const save = dialog.getByRole('button', { name: t('categories.save') });

  await user.type(dialog.getByLabelText(t('categories.name')), 'Tạm ngừng');
  await user.click(dialog.getByRole('checkbox'));
  fireEvent.click(save);
  fireEvent.click(save);
  expect(await dialog.findByRole('alert')).toHaveTextContent(t('categories.partialCreate'));

  await waitFor(() => {
    expect(save).toBeEnabled();
  });
  await user.click(save);
  expect(await screen.findByText(t('categories.created'))).toBeVisible();
  expect(writes(request.mock.calls).map(({ method }) => method)).toEqual([
    'POST',
    'PATCH',
    'PATCH',
  ]);
});
