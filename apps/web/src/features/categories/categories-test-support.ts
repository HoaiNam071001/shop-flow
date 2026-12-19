import { categorySchema, type Category } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, type queries } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createElement, Fragment, type ReactNode } from 'react';
import { vi } from 'vitest';

import { CATEGORIES_PATH } from '@/lib/catalog-api';

import { CategoriesScreen } from './CategoriesScreen';

const ID_SUFFIX_LENGTH = 12;
const IDS = { drinks: 1, tea: 2, milkTea: 3, food: 4 };

export function category(id: number, name: string, extra: Partial<Category> = {}): Category {
  return {
    id: `0198a000-0000-7000-8000-${String(id).padStart(ID_SUFFIX_LENGTH, '0')}`,
    name,
    parentId: null,
    sort: 0,
    isActive: true,
    productCount: 0,
    ...extra,
  };
}

export const DRINKS = category(IDS.drinks, 'Đồ uống', { productCount: 2 });
export const TEA = category(IDS.tea, 'Trà', {
  parentId: DRINKS.id,
  productCount: 3,
  isActive: false,
});
export const MILK_TEA = category(IDS.milkTea, 'Trà sữa', { parentId: TEA.id, productCount: 5 });
export const FOOD = category(IDS.food, 'Đồ ăn', { sort: 1 });
export const FIXTURE = [MILK_TEA, TEA, FOOD, DRINKS];

type Respond = (url: URL, init: RequestInit) => Response | Promise<Response>;
type Request = [url: string, init: RequestInit];
type HttpMock = ReturnType<typeof vi.fn<Respond>>;

export function mount(
  respond: Respond,
  manage = true,
): ReturnType<typeof vi.fn<(url: string, init: RequestInit) => Response | Promise<Response>>> {
  const request = vi.fn((url: string, init: RequestInit) => respond(new URL(url), init));
  vi.stubGlobal('fetch', request);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const frame = (actions: ReactNode, content: ReactNode): ReactNode =>
    createElement(Fragment, null, createElement('header', null, actions), content);
  render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(CategoriesScreen, { token: 'token', userId: 'tester', manage, frame }),
    ),
  );
  return request;
}

export function bodyOf(init: RequestInit): unknown {
  return typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
}

export function memoryApi(initial: readonly Category[]): HttpMock {
  let rows = [...initial];
  return vi.fn((url, init) => {
    if (init.method === 'GET') {
      return Response.json(rows);
    }
    const id = url.pathname.slice(CATEGORIES_PATH.length + 1);
    const previous = rows.find((row) => row.id === id) ?? category(rows.length + 100, '');
    const body = bodyOf(init);
    const next = categorySchema.parse(Object.assign({}, previous, body));
    rows = [...rows.filter((row) => row.id !== next.id), next];
    return Response.json(next);
  });
}

export function writes(calls: Request[]): { id: string; method?: string; body: unknown }[] {
  return calls
    .filter(([, init]) => init.method !== 'GET')
    .map(([url, init]) => ({
      id: new URL(url).pathname.slice(CATEGORIES_PATH.length + 1),
      method: init.method,
      body: bodyOf(init),
    }));
}

export async function openDialog(name: string): Promise<ReturnType<typeof within<typeof queries>>> {
  await userEvent.click(await screen.findByRole('button', { name }));
  return within(screen.getByRole('dialog'));
}

export function row(name: string): HTMLElement {
  const element = screen.getByRole('button', { name }).closest('tr');
  if (!element) {
    throw new Error(`No row for ${name}`);
  }
  return element;
}
