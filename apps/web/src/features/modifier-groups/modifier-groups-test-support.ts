import {
  modifierGroupSchema,
  modifierSchema,
  type Modifier,
  type ModifierGroup,
} from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, type queries } from '@testing-library/react';
import type { userEvent } from '@testing-library/user-event';
import { createElement, Fragment, type ReactNode } from 'react';
import { afterEach, vi } from 'vitest';

import { MODIFIER_GROUPS_PATH } from '@/lib/catalog-api';

import { ModifierGroupsScreen } from './ModifierGroupsScreen';

const UUID_SUFFIX_LENGTH = 12;
const FIRST_GROUP = 10;
const FIRST_VALUE = 20;
const PRICE = 7000;
const ADDED_BASE = 500;
const GROUP_ID_INDEX = 1;
const VALUE_ID_INDEX = 3;
const TOPPING_MAX = 3;
const PUDDING_INDEX = 3;
const LOTUS_INDEX = 4;
const JELLY_INDEX = 5;

export function fixtureId(value: number): string {
  return `0198a000-0000-7000-8000-${String(value).padStart(UUID_SUFFIX_LENGTH, '0')}`;
}

export function value(index: number, name: string, settings: Partial<Modifier> = {}): Modifier {
  return {
    id: fixtureId(FIRST_VALUE + index),
    name,
    priceDelta: 0,
    sort: index,
    isActive: true,
    ...settings,
  };
}

export const SUGAR = {
  id: fixtureId(FIRST_GROUP),
  name: 'Mức đường',
  minSelect: 1,
  maxSelect: 1,
  isActive: true,
  sort: 0,
  modifiers: [value(0, 'Ít đường'), value(1, 'Nhiều đường', { priceDelta: PRICE })],
} satisfies ModifierGroup;
export const ICE = {
  ...SUGAR,
  id: fixtureId(FIRST_GROUP + 1),
  name: 'Mức đá',
  minSelect: 0,
  sort: 1,
  modifiers: [value(0, 'Ít đá')],
} satisfies ModifierGroup;
export const TOPPING = {
  ...SUGAR,
  id: fixtureId(FIRST_GROUP + 2),
  name: 'Món thêm',
  minSelect: 0,
  maxSelect: TOPPING_MAX,
  sort: 2,
  isActive: false,
  modifiers: [
    value(0, 'Thạch dừa', { priceDelta: PRICE }),
    value(1, 'Trân châu'),
    value(2, 'Kem'),
    value(PUDDING_INDEX, 'Pudding'),
    value(LOTUS_INDEX, 'Hạt sen'),
    value(JELLY_INDEX, 'Sương sáo', { isActive: false }),
  ],
} satisfies ModifierGroup;

type Respond = (url: URL, init: RequestInit) => Response | Promise<Response>;
type Request = [url: string, init: RequestInit];

afterEach(() => {
  vi.unstubAllGlobals();
});

export function mount(
  respond: Respond,
  manage = true,
): ReturnType<typeof vi.fn<(...request: Request) => ReturnType<Respond>>> {
  const request = vi.fn((url: string, init: RequestInit) => respond(new URL(url), init));
  vi.stubGlobal('fetch', request);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const frame = (actions: ReactNode, content: ReactNode): ReactNode =>
    createElement(Fragment, null, createElement('header', null, actions), content);
  render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(ModifierGroupsScreen, {
        token: 'token',
        userId: 'tester',
        manage,
        frame,
      }),
    ),
  );
  return request;
}

export function page(items: readonly ModifierGroup[], nextCursor: string | null = null): Response {
  return Response.json({ items, nextCursor });
}

function bodyOf(init: RequestInit): unknown {
  return typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
}

export function writes(calls: Request[]): { path: string; method?: string; body: unknown }[] {
  return calls
    .filter(([, init]) => init.method !== 'GET')
    .map(([url, init]) => ({
      path: new URL(url).pathname.slice(MODIFIER_GROUPS_PATH.length),
      method: init.method,
      body: bodyOf(init),
    }));
}

export function memoryApi(initial: readonly ModifierGroup[]): Respond {
  const groups = new Map(initial.map((group) => [group.id, group]));
  let next = ADDED_BASE;
  return (url, init) => {
    if (init.method === 'GET') {
      return page([...groups.values()]);
    }
    const path = url.pathname.slice(MODIFIER_GROUPS_PATH.length).split('/');
    const group = groups.get(path[GROUP_ID_INDEX] ?? '');
    const body = bodyOf(init);
    if (path.length === 1 && init.method === 'POST') {
      const input = modifierGroupSchema
        .innerType()
        .omit({ id: true, modifiers: true })
        .extend({
          modifiers: modifierSchema.omit({ id: true }).array(),
        })
        .parse(body);
      const created = {
        ...input,
        id: fixtureId(next++),
        modifiers: input.modifiers.map((row) => ({ ...row, id: fixtureId(next++) })),
      };
      groups.set(created.id, created);
      return Response.json(created);
    }
    if (!group) {
      return new Response(null, { status: 404 });
    }
    if (path.length === 2) {
      const updated = modifierGroupSchema.parse(Object.assign({}, group, body));
      groups.set(updated.id, updated);
      return Response.json(updated);
    }
    const previous = group.modifiers.find(({ id }) => id === path[VALUE_ID_INDEX]);
    const saved = modifierSchema.parse(
      Object.assign({ id: previous?.id ?? fixtureId(next++) }, previous, body),
    );
    groups.set(group.id, {
      ...group,
      modifiers: [...group.modifiers.filter(({ id }) => id !== saved.id), saved],
    });
    return Response.json(saved);
  };
}

export type User = ReturnType<typeof userEvent.setup>;

export async function open(
  user: User,
  name = 'Thêm nhóm',
): Promise<ReturnType<typeof within<typeof queries>>> {
  const button = await screen.findByRole('button', { name });
  await user.click(button);
  return within(screen.getByRole('dialog'));
}

export async function choose(user: User, name: string, option: string): Promise<void> {
  await user.click(screen.getByRole('combobox', { name: (label) => label.startsWith(name) }));
  await user.click(screen.getByRole('option', { name: option }));
}
