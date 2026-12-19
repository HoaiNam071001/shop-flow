import { CATEGORY_MAX_DEPTH } from '@shopflow/contracts';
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
  row,
  writes,
} from './categories-test-support';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const transfer = () => ({ setData: vi.fn(), effectAllowed: '', dropEffect: '' });

function drag(source: HTMLElement, target: HTMLElement, clientY: number): void {
  vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 100));
  // jsdom lacks DragEvent. MouseEvent supplies clientY and Testing Library adds dataTransfer.
  vi.stubGlobal('DragEvent', MouseEvent);
  const dataTransfer = transfer();
  fireEvent.dragStart(source, { dataTransfer });
  fireEvent.dragOver(target, { dataTransfer, clientY });
  fireEvent.drop(target, { dataTransfer, clientY });
  fireEvent.dragEnd(source, { dataTransfer });
}

it('when using order buttons then PATCHes are sequential and focus stays on the moved row', async () => {
  const request = mount(memoryApi(FIXTURE));
  const down = await screen.findByRole('button', {
    name: tf('categories.moveDown', { name: DRINKS.name }),
  });
  down.focus();

  await userEvent.keyboard('{Enter}');
  expect(await screen.findByText(t('categories.moved'))).toBeVisible();
  expect(writes(request.mock.calls)).toEqual([
    { id: FOOD.id, method: 'PATCH', body: { sort: 0 } },
    { id: DRINKS.id, method: 'PATCH', body: { sort: 1 } },
  ]);
  expect(down).toHaveFocus();
  expect(down).toHaveAttribute('aria-disabled', 'true');
  expect(row(FOOD.name).compareDocumentPosition(row(DRINKS.name))).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
});

it.each([
  ['before', 10, FOOD, DRINKS],
  ['after', 90, DRINKS, FOOD],
])(
  'when dropping %s a sibling then only changed sibling sorts are saved',
  async (_zone, y, source, target) => {
    const request = mount(memoryApi(FIXTURE));
    await screen.findByRole('button', { name: FOOD.name });
    drag(row(source.name), row(target.name), y);

    expect(await screen.findByText(t('categories.moved'))).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      { id: FOOD.id, method: 'PATCH', body: { sort: 0 } },
      { id: DRINKS.id, method: 'PATCH', body: { sort: 1 } },
    ]);
  },
);

it('when dropping into a collapsed branch then the moved category is appended and revealed', async () => {
  const request = mount(memoryApi(FIXTURE));
  await screen.findByRole('button', { name: FOOD.name });
  drag(row(FOOD.name), row(TEA.name), 50);

  expect(await screen.findByText(t('categories.moved'))).toBeVisible();
  expect(writes(request.mock.calls)).toEqual([
    { id: FOOD.id, method: 'PATCH', body: { parentId: TEA.id, sort: 1 } },
  ]);
  expect(
    screen.getByRole('button', { name: tf('categories.toggleBranch', { name: TEA.name }) }),
  ).toHaveAttribute('aria-expanded', 'true');
});

it.each([
  [DRINKS.name, t('categories.moveCycle')],
  [TEA.name, t('categories.moveCycle')],
  ['Bánh kem', tf('categories.moveDepth', { depth: CATEGORY_MAX_DEPTH })],
])(
  'when dropping onto %s would make an invalid tree then no PATCH is sent',
  async (target, message) => {
    const sweets = category(7, 'Bánh ngọt', { parentId: FOOD.id });
    const cake = category(8, 'Bánh kem', { parentId: sweets.id });
    const request = mount(memoryApi([...FIXTURE, sweets, cake]));
    await screen.findByRole('button', { name: DRINKS.name });
    await userEvent.click(screen.getByRole('button', { name: t('categories.expand') }));
    drag(row(DRINKS.name), row(target), 50);

    expect(await screen.findByText(message)).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([]);
  },
);

it('when a later PATCH fails then the optimistic tree and the earlier write are restored', async () => {
  const api = memoryApi(FIXTURE);
  let fail: (response: Response) => void = () => undefined;
  const secondWrite = new Promise<Response>((resolve) => {
    fail = resolve;
  });
  const request = mount((url, init) =>
    init.method === 'PATCH' && url.pathname.endsWith(DRINKS.id) ? secondWrite : api(url, init),
  );
  const down = await screen.findByRole('button', {
    name: tf('categories.moveDown', { name: DRINKS.name }),
  });
  await userEvent.click(down);

  await waitFor(() => {
    expect(row(FOOD.name).compareDocumentPosition(row(DRINKS.name))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(writes(request.mock.calls)).toHaveLength(2);
  });
  fail(new Response(null, { status: 500 }));

  expect(await screen.findByText(t('categories.moveFailed'))).toBeVisible();
  expect(row(DRINKS.name).compareDocumentPosition(row(FOOD.name))).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(writes(request.mock.calls)).toEqual([
    { id: FOOD.id, method: 'PATCH', body: { sort: 0 } },
    { id: DRINKS.id, method: 'PATCH', body: { sort: 1 } },
    { id: FOOD.id, method: 'PATCH', body: { sort: 1 } },
  ]);
});
