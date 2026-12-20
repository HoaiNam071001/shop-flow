import type { FloorDecor } from '@shopflow/contracts';

import type { MessageKey } from '@/i18n';

export type FloorMode = 'select' | 'draw' | 'erase' | FloorDecor['kind'] | 'pan';
type ModeLabel = { mode: FloorMode; label: MessageKey; hint: MessageKey };

export const FLOOR_MODES: readonly ModeLabel[] = [
  { mode: 'select', label: 'floor.select', hint: 'floor.selectHint' },
  { mode: 'draw', label: 'floor.draw', hint: 'floor.drawHint' },
  { mode: 'erase', label: 'floor.erase', hint: 'floor.eraseHint' },
  { mode: 'wall', label: 'floor.wall', hint: 'floor.wallHint' },
  { mode: 'door', label: 'floor.door', hint: 'floor.doorHint' },
  { mode: 'bar', label: 'floor.bar', hint: 'floor.barHint' },
  { mode: 'pan', label: 'floor.pan', hint: 'floor.panHint' },
];

export const DECOR_LABELS: Record<FloorDecor['kind'], MessageKey> = {
  wall: 'floor.wall',
  door: 'floor.door',
  bar: 'floor.bar',
};
