import type { FloorPlanView } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { type ReactNode } from 'react';
import { afterEach, beforeEach, vi } from 'vitest';

import { ROUTES } from '@/app/routes';

import { FloorEditorScreen } from './FloorEditorScreen';

const BRANCH_ID = '0198a000-0000-7000-8000-000000000001';
const ZONE_ID = '0198a000-0000-7000-8000-000000000002';
const TABLE_ID = '0198a000-0000-7000-8000-000000000003';
const MOCK_CELL_SIZE = 50;
const BOARD_SIZE = 4;
const POINTER_ID = 1;
export const ZONE_NAME = 'Tầng 1';

class TestPointerEvent extends MouseEvent {
  readonly pointerId = POINTER_ID;
}

beforeEach(() => {
  window.history.replaceState(null, '', ROUTES.floorEditor);
  vi.stubGlobal('PointerEvent', TestPointerEvent);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

export function floorView(): FloorPlanView {
  return {
    version: 0,
    zones: [
      {
        id: ZONE_ID,
        name: ZONE_NAME,
        width: BOARD_SIZE,
        height: BOARD_SIZE,
        decor: [],
        tables: [{ id: TABLE_ID, code: 'A1', seats: 2, cells: [[1, 1]] }],
      },
    ],
    unassigned: [],
  };
}

export function mountFloor(
  respond: (init?: RequestInit) => Response,
  manage = true,
): ReturnType<typeof vi.fn> {
  const request = vi.fn((_url: string, init?: RequestInit) => Promise.resolve(respond(init)));
  vi.stubGlobal('fetch', request);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <FloorEditorScreen
        branchId={BRANCH_ID}
        userId="owner"
        token="token"
        manage={manage}
        navigation={{ changeBranch: vi.fn(), signOut: vi.fn() }}
        frame={(actions: ReactNode, content: ReactNode) => (
          <>
            <a href={ROUTES.branches}>Chi nhánh</a>
            {actions}
            {content}
          </>
        )}
      />
    </QueryClientProvider>,
  );
  return request;
}

type Cell = [number, number];

export function drag(start: Cell, end: Cell, shiftKey = false): void {
  const grid = screen.getByRole('region', { name: ZONE_NAME }).firstElementChild;
  if (!(grid instanceof HTMLElement)) {
    throw new Error('Expected floor grid');
  }
  const size = BOARD_SIZE * MOCK_CELL_SIZE;
  vi.spyOn(grid, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, size, size));
  function coords([x, y]: Cell): MouseEventInit {
    return { clientX: x * MOCK_CELL_SIZE + 1, clientY: y * MOCK_CELL_SIZE + 1, shiftKey };
  }
  fireEvent.pointerDown(grid, coords(start));
  fireEvent.pointerMove(grid, coords(end));
  fireEvent.pointerUp(grid, coords(end));
}
