import {
  kitchenSetupSchema,
  printerInputSchema,
  stationActiveSchema,
  stationInputSchema,
  type Category,
  type KitchenSetup,
  type Printer,
  type ProductType,
  type Station,
} from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, type queries } from '@testing-library/react';
import type { userEvent } from '@testing-library/user-event';
import { createElement, Fragment, type ReactNode } from 'react';
import { afterEach, vi } from 'vitest';

import { StationsScreen } from './StationsScreen';
import type { StationsTab } from './use-stations-screen';

const UUID_SUFFIX_LENGTH = 12;
const ADDED_BASE = 900;
const CONFLICT = 409;
const NOT_FOUND = 404;
const BRANCH = 'branch-1';
const TYPE_BASE = 1;
const CATEGORY_BASE = 10;
const PRINTER_BASE = 20;
const STATION_BASE = 30;

export function fixtureId(value: number): string {
  return `0198a000-0000-7000-8000-${String(value).padStart(UUID_SUFFIX_LENGTH, '0')}`;
}

function type(n: number, name: string, needsPrep: boolean): ProductType {
  return {
    id: fixtureId(n),
    key: `type_${String(n)}`,
    name,
    behaviors: { needs_prep: needsPrep },
    isActive: true,
    attributes: [],
  };
}

function category(n: number, name: string): Category {
  return { id: fixtureId(n), parentId: null, name, sort: n, isActive: true, productCount: 0 };
}

export const DRINK = type(TYPE_BASE, 'Đồ uống', true);
export const FOOD = type(TYPE_BASE + 1, 'Đồ ăn', true);
export const MERCH = type(TYPE_BASE + 2, 'Hàng bán lẻ', false);
export const COFFEE = category(CATEGORY_BASE, 'Cà phê');
export const DESSERT = category(CATEGORY_BASE + 1, 'Tráng miệng');

export const BAR_PRINTER: Printer = {
  id: fixtureId(PRINTER_BASE),
  name: 'Máy in quầy bar',
  connection: 'lan',
  host: '192.168.1.50',
  port: 9100,
  paperWidth: 80,
  copies: 1,
};
export const RECEIPT_PRINTER: Printer = {
  ...BAR_PRINTER,
  id: fixtureId(PRINTER_BASE + 1),
  name: 'Máy in hóa đơn',
  connection: 'usb',
  host: null,
  port: null,
};

function station(n: number, name: string, settings: Partial<Station> = {}): Station {
  return {
    id: fixtureId(STATION_BASE + n),
    name,
    color: '#3e63dd',
    printerId: null,
    productTypeIds: [],
    categoryIds: [],
    autoPrint: true,
    showOnScreen: true,
    isActive: true,
    sort: n,
    ...settings,
  };
}

export const BAR = station(0, 'Pha chế', { productTypeIds: [DRINK.id], printerId: BAR_PRINTER.id });
export const HOT = station(1, 'Bếp nóng', { color: '#d6343a', categoryIds: [DESSERT.id] });
export const SETUP: KitchenSetup = {
  stations: [BAR, HOT],
  printers: [BAR_PRINTER, RECEIPT_PRINTER],
  defaultStationId: BAR.id,
};

type Request = [url: string, init: RequestInit];
export type Respond = (url: URL, init: RequestInit) => Response | Promise<Response>;

function bodyOf(init: RequestInit): unknown {
  return typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
}

function lookups(url: URL): Response | undefined {
  if (url.pathname.endsWith('/catalog/product-types')) {
    return Response.json({ items: [DRINK, FOOD, MERCH], nextCursor: null });
  }
  if (url.pathname.endsWith('/catalog/categories')) {
    return Response.json([COFFEE, DESSERT]);
  }
  return undefined;
}

function conflict(reason: string): Response {
  return Response.json(
    { error: { code: 'CONFLICT', message: 'conflict', details: { reason } } },
    { status: CONFLICT },
  );
}

type Write = { method: string; path: string; body: unknown };
type Handler = (setup: KitchenSetup, write: Write, nextId: () => string) => KitchenSetup | Response;

function addStation(
  setup: KitchenSetup,
  { body }: Write,
  nextId: () => string,
): KitchenSetup | Response {
  const input = stationInputSchema.parse(body);
  if (setup.stations.some(({ name }) => name.toLowerCase() === input.name.toLowerCase())) {
    return conflict('name_taken');
  }
  const created = { ...input, id: nextId(), isActive: true, sort: setup.stations.length };
  return { ...setup, stations: [...setup.stations, created] };
}

function setActive(setup: KitchenSetup, { path, body }: Write): KitchenSetup {
  const id = path.split('/')[1];
  const { isActive } = stationActiveSchema.parse(body);
  return { ...setup, stations: setup.stations.map((s) => (s.id === id ? { ...s, isActive } : s)) };
}

const HANDLERS: { matches: (write: Write) => boolean; apply: Handler }[] = [
  { matches: (w) => w.method === 'POST' && w.path === 'stations', apply: addStation },
  {
    matches: (w) => w.method === 'POST' && w.path === 'printers',
    apply: (setup, { body }, nextId) => ({
      ...setup,
      printers: [...setup.printers, { ...printerInputSchema.parse(body), id: nextId() }],
    }),
  },
  { matches: (w) => w.method === 'PUT' && w.path.endsWith('/active'), apply: setActive },
  {
    matches: (w) => w.method === 'DELETE',
    apply: (setup, { path }) => ({
      ...setup,
      printers: setup.printers.filter((p) => p.id !== path.split('/')[1]),
    }),
  },
];

/** A small stand-in for the API: writes change the setup and answer it, like the server. */
export function memoryApi(initial: KitchenSetup = SETUP): Respond {
  let setup = structuredClone(initial);
  let next = ADDED_BASE;
  const nextId = (): string => fixtureId(next++);
  return (url, init) => {
    const lookup = lookups(url);
    const method = init.method ?? 'GET';
    if (lookup) {
      return lookup;
    }
    if (method === 'GET') {
      return Response.json(kitchenSetupSchema.parse(setup));
    }
    const write = {
      method,
      path: url.pathname.split(`/branches/${BRANCH}/`)[1] ?? '',
      body: bodyOf(init),
    };
    const handler = HANDLERS.find(({ matches }) => matches(write));
    const result = handler
      ? handler.apply(setup, write, nextId)
      : new Response(null, { status: NOT_FOUND });
    if (result instanceof Response) {
      return result;
    }
    setup = result;
    return Response.json(kitchenSetupSchema.parse(setup));
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

type Options = { manage?: boolean; tab?: StationsTab };

export function mount(
  respond: Respond,
  { manage = true, tab = 'stations' }: Options = {},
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
      createElement(StationsScreen, {
        caller: { token: 'token', userId: 'tester', branchId: BRANCH },
        manage,
        initialTab: tab,
        frame,
      }),
    ),
  );
  return request;
}

export function writes(calls: Request[]): { path: string; method?: string; body: unknown }[] {
  return calls
    .filter(([, init]) => init.method !== undefined && init.method !== 'GET')
    .map(([url, init]) => ({
      path: new URL(url).pathname.split(`/branches/${BRANCH}/`)[1] ?? '',
      method: init.method,
      body: bodyOf(init),
    }));
}

export type User = ReturnType<typeof userEvent.setup>;

export async function openDialog(
  user: User,
  name: string,
): Promise<ReturnType<typeof within<typeof queries>>> {
  await user.click(await screen.findByRole('button', { name }));
  return within(screen.getByRole('dialog'));
}

export async function choose(user: User, label: string, option: string): Promise<void> {
  await user.click(screen.getByRole('combobox', { name: (name) => name.startsWith(label) }));
  await user.click(screen.getByRole('option', { name: option }));
}
