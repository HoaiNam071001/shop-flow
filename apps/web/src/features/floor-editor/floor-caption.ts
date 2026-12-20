import { type FloorCell } from '@shopflow/contracts';

import { cellKey, type Box } from './floor-geometry';

/** Keep the label inside the largest solid rectangle of a concave piece. */
export function captionBox(cells: FloorCell[]): Box {
  const runs = new Map<string, number>();
  const sorted = [...cells].sort(([a], [b]) => b - a);
  for (const [x, y] of sorted) {
    runs.set(cellKey([x, y]), 1 + (runs.get(cellKey([x + 1, y])) ?? 0));
  }
  let best: Box = { x: 0, y: 0, w: 0, h: 0 };
  for (const [x, y] of cells) {
    let w = Infinity;
    for (let h = 1; w > 0; h += 1) {
      w = Math.min(w, runs.get(cellKey([x, y + h - 1])) ?? 0);
      if (w * h > best.w * best.h) {
        best = { x, y, w, h };
      }
    }
  }
  return best;
}
