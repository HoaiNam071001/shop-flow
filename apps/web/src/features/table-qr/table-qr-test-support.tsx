import type { TableQr, TableQrPage } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, vi } from 'vitest';

import { TableQrScreen } from './TableQrScreen';

const BRANCH_ID = '0198a000-0000-7000-8000-000000000001';
const ID_DIGITS = 12;
const TOKEN = 'AbCdEfGhIjKlMnOpQrStUv';
export const NEW_TOKEN = 'ZyXwVuTsRqPoNmLkJiHgFe';

/** The server's side of the QR screen, kept in memory. */
export class FakeQr {
  readonly calls: string[] = [];

  constructor(
    public enabled: boolean,
    readonly tables: TableQr[],
  ) {}

  enable(): void {
    this.enabled = true;
  }

  issue(id: string): void {
    const table = this.tables.find((item) => item.id === id);
    if (table) {
      table.token = NEW_TOKEN;
    }
  }
}

export function qrTable(index: number, token: string | null = null): TableQr {
  const id = `0198b000-0000-7000-8000-${String(index).padStart(ID_DIGITS, '0')}`;
  return { id, code: `T${String(index)}`, zone: index % 2 ? 'Tầng 1' : 'Tầng 2', token };
}

export const knownToken = (): string => TOKEN;

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function answer(state: FakeQr, url: string, method: string): Response {
  state.calls.push(`${method} ${url}`);
  const issued = /tables\/([^/]+)\/qr$/.exec(url);
  if (method === 'POST' && issued?.[1]) {
    state.issue(issued[1]);
    return Response.json({ id: issued[1], token: NEW_TOKEN }, { status: 201 });
  }
  if (method === 'PUT') {
    state.enable();
    return Response.json({ enabled: true });
  }
  const page: TableQrPage = { enabled: state.enabled, items: state.tables, nextCursor: null };
  return Response.json(page);
}

type Frame = (actions: ReactNode, content: ReactNode) => ReactNode;

const plainFrame: Frame = (actions, content) => (
  <>
    <div>{actions}</div>
    {content}
  </>
);

/** Renders the screen against whatever `fetch` is currently stubbed. */
export function renderQr(frame: Frame = plainFrame): void {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <TableQrScreen
        caller={{ token: 'tok', userId: 'u1', branchId: BRANCH_ID }}
        branchName="Quán Lan"
        frame={frame}
      />
    </QueryClientProvider>,
  );
}

export function mountQr(state: FakeQr): void {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) =>
      Promise.resolve(answer(state, url, init?.method ?? 'GET')),
    ),
  );
  renderQr();
}
