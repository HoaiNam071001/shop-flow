import { ERROR_CODES, floorPlanSchema } from '@shopflow/contracts';
import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { drag, floorView, mountFloor, ZONE_NAME } from './floor-editor-test-support';

const tableButton = (code: string): HTMLElement =>
  screen.getByRole('button', { name: new RegExp(`^${code} ·`) });
const action = (name: string): HTMLElement => screen.getByRole('button', { name });

it('draws, edits and deletes a table through its form and supports undo and redo', async () => {
  const user = userEvent.setup();
  mountFloor(() => Response.json(floorView()));
  await screen.findByRole('region', { name: ZONE_NAME });
  await user.click(action('Vẽ bàn'));
  drag([2, 2], [3, 2]);
  expect(screen.getByText('2 ô vuông')).toBeVisible();
  await user.type(screen.getByRole('textbox', { name: 'Mã bàn' }), 'b2');
  expect(screen.getByRole('textbox', { name: 'Mã bàn' })).toHaveValue('B2');
  await user.click(action('Áp dụng'));
  await user.click(action('Chọn / Di chuyển'));
  drag([2, 2], [2, 2]);
  const seats = screen.getByRole('spinbutton', { name: 'Số chỗ' });
  await user.clear(seats);
  await user.type(seats, '5');
  await user.click(action('Áp dụng'));
  expect(tableButton('B2')).toHaveAccessibleName('B2 · 5 chỗ');
  await user.click(action('↶ Hoàn tác'));
  expect(tableButton('B2')).toHaveAccessibleName('B2 · 2 chỗ');
  await user.click(action('↷ Làm lại'));
  expect(tableButton('B2')).toHaveAccessibleName('B2 · 5 chỗ');
  drag([2, 2], [2, 2]);
  await user.click(action('Xóa bàn'));
  expect(screen.queryByRole('button', { name: /B2 ·/ })).toBeNull();
});

it('moves and erases footprint cells and reports collisions', async () => {
  const user = userEvent.setup();
  mountFloor(() => Response.json(floorView()));
  await screen.findByRole('region', { name: ZONE_NAME });
  await user.click(action('Tường'));
  drag([2, 1], [2, 1]);
  await user.click(action('Chọn / Di chuyển'));
  drag([1, 1], [2, 1]);
  expect(screen.getByRole('alert')).toHaveTextContent('Ô đã có bàn hoặc vật dụng.');
  drag([1, 1], [-1, 1]);
  expect(screen.getByRole('alert')).toHaveTextContent('Vượt giới hạn lưới.');
  drag([1, 1], [3, 2]);
  await user.click(action('Tẩy'));
  drag([3, 2], [3, 2]);
  expect(screen.queryByRole('button', { name: /A1 ·/ })).toBeNull();
  await user.click(action('↶ Hoàn tác'));
  expect(tableButton('A1')).toBeVisible();
});

it('extends a table through its folded form and returns to its details', async () => {
  const user = userEvent.setup();
  mountFloor(() => Response.json(floorView()));
  await screen.findByRole('region', { name: ZONE_NAME });
  drag([1, 1], [1, 1]);
  await user.click(action('+ Thêm ô'));
  expect(action('Chi tiết bàn')).toBeVisible();
  drag([2, 1], [2, 1]);
  expect(screen.getByText('2 ô vuông')).toBeVisible();
  await user.click(action('↻ Xoay 90°'));
  await user.click(action('Áp dụng'));
  expect(tableButton('A1')).toBeVisible();
});

it('adds and renames zones, rejects duplicates and blocks a grid that would cut a table', async () => {
  const user = userEvent.setup();
  mountFloor(() => Response.json(floorView()));
  await screen.findByRole('region', { name: ZONE_NAME });
  await user.click(action('+ Khu vực'));
  const dialog = within(screen.getByRole('dialog'));
  const name = dialog.getByRole('textbox', { name: 'Tên khu vực' });
  await user.type(name, 'tẦNG 1');
  await user.click(dialog.getByRole('button', { name: 'Áp dụng' }));
  expect(dialog.getByText('Nhập tên khu vực khác.')).toBeVisible();
  await user.clear(name);
  await user.type(name, 'Tầng 2');
  await user.click(dialog.getByRole('button', { name: 'Áp dụng' }));
  await user.click(action('Đổi tên'));
  const renamed = within(screen.getByRole('dialog'));
  await user.clear(renamed.getByRole('textbox'));
  await user.type(renamed.getByRole('textbox'), 'Sân vườn');
  await user.click(renamed.getByRole('button', { name: 'Áp dụng' }));
  expect(action('Sân vườn')).toHaveAttribute('aria-pressed', 'true');
  await user.click(action(ZONE_NAME));
  await user.click(action('Lưới 4 × 4'));
  const size = within(screen.getByRole('dialog'));
  const width = size.getByRole('spinbutton', { name: 'Số cột' });
  await user.clear(width);
  await user.type(width, '1');
  await user.click(size.getByRole('button', { name: 'Áp dụng' }));
  expect(size.getByRole('alert')).toHaveTextContent('Lưới mới sẽ cắt mất bàn hoặc vật dụng.');
});

it('shows loading, retries a failed load and explains an empty branch', async () => {
  const user = userEvent.setup();
  let first = true;
  mountFloor(() => {
    if (first) {
      first = false;
      return new Response(null, { status: 503 });
    }
    return Response.json({ version: 0, unassigned: [], zones: [] });
  });
  expect(screen.getByRole('status')).toHaveTextContent('Đang tải');
  expect(await screen.findByRole('alert')).toHaveTextContent('Không thể tải sơ đồ bàn.');
  await user.click(action('Thử lại'));
  expect(await screen.findByText(/Hãy thêm khu vực đầu tiên/)).toBeVisible();
});

it('shows the server conflict and blocks navigation with unsaved changes', async () => {
  const user = userEvent.setup();
  mountFloor((init) =>
    init?.method === 'PUT'
      ? Response.json(
          {
            error: {
              code: ERROR_CODES.CONFLICT,
              message: 'Conflict',
              details: { reason: 'open_order', codes: ['A1'] },
            },
          },
          { status: 409 },
        )
      : Response.json(floorView()),
  );
  await screen.findByRole('region', { name: ZONE_NAME });
  drag([1, 1], [2, 1]);
  await user.click(action('Lưu sơ đồ'));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Không thể xóa bàn đang có đơn mở: A1.',
  );
  await user.click(screen.getByRole('link', { name: 'Chi nhánh' }));
  const confirmation = within(screen.getByRole('alertdialog'));
  expect(confirmation.getByText('Các thay đổi chưa lưu sẽ bị mất.')).toBeVisible();
  await user.click(confirmation.getByRole('button', { name: 'Ở lại' }));
  expect(screen.getByRole('status')).toHaveTextContent('Chưa lưu');
});

it('shows the layout without editing tools when read-only', async () => {
  mountFloor(() => Response.json(floorView()), false);
  expect(await screen.findByText('Bạn chỉ có quyền xem sơ đồ bàn.')).toBeVisible();
  expect(screen.getByText('A1')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Vẽ bàn' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Lưu sơ đồ' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'In QR bàn' })).toBeNull();
});

it('keeps the undo history and uses the new version after saving a move', async () => {
  const user = userEvent.setup();
  const view = floorView();
  const write = mountFloor((init) => {
    if (init?.method !== 'PUT' || typeof init.body !== 'string') {
      return Response.json(view);
    }
    const body: unknown = JSON.parse(init.body);
    const parsed = floorPlanSchema.parse(body);
    const zone = parsed.zones[0];
    const table = zone?.tables[0];
    const current = view.zones[0]?.tables[0];
    if (!table?.id || !zone || !current) {
      throw new Error('Expected a persisted table');
    }
    return Response.json({
      version: parsed.version + 1,
      archivedTableIds: [],
      unassigned: [],
      zones: [
        {
          ...zone,
          tables: [{ id: table.id, code: table.code, seats: table.seats, cells: table.cells }],
        },
      ],
    });
  });
  await screen.findByRole('region', { name: ZONE_NAME });
  drag([1, 1], [2, 1]);
  await user.click(action('Lưu sơ đồ'));
  await waitFor(() => {
    expect(screen.getByRole('status')).toHaveTextContent('Đã lưu');
  });
  await user.click(action('↶ Hoàn tác'));
  expect(screen.getByRole('status')).toHaveTextContent('Chưa lưu');
  await user.click(action('Lưu sơ đồ'));
  await waitFor(() => {
    expect(screen.getByRole('status')).toHaveTextContent('Đã lưu');
  });
  const bodies = write.mock.calls.flatMap(([, init]: unknown[]) => {
    if (
      typeof init === 'object' &&
      init !== null &&
      'method' in init &&
      init.method === 'PUT' &&
      'body' in init &&
      typeof init.body === 'string'
    ) {
      return [floorPlanSchema.parse(JSON.parse(init.body))];
    }
    return [];
  });
  expect(bodies[1]?.version).toBe(1);
  expect(bodies[1]?.zones[0]?.tables[0]?.cells).toEqual([[1, 1]]);
});

it('can save an automatically placed legacy table without editing its layout', async () => {
  const user = userEvent.setup();
  const view = floorView();
  const legacy = view.zones[0]?.tables[0];
  if (!legacy) {
    throw new Error('Expected the legacy table fixture');
  }
  legacy.cells = null;
  const saved: ReturnType<typeof floorPlanSchema.parse>[] = [];
  mountFloor((init) => {
    if (init?.method !== 'PUT' || typeof init.body !== 'string') {
      return Response.json(view);
    }
    const parsed = floorPlanSchema.parse(JSON.parse(init.body));
    saved.push(parsed);
    legacy.cells = parsed.zones[0]?.tables[0]?.cells ?? null;
    return Response.json({ ...view, version: parsed.version + 1, archivedTableIds: [] });
  });
  await screen.findByRole('region', { name: ZONE_NAME });
  await user.click(action('Lưu sơ đồ'));
  await waitFor(() => {
    expect(screen.getByRole('status')).toHaveTextContent('Đã lưu');
  });
  expect(saved[0]?.zones[0]?.tables[0]).toMatchObject({ id: legacy.id, cells: [[0, 0]] });
});
