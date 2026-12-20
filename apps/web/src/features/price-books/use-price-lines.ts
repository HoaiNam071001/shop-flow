import type { PriceLine } from '@shopflow/contracts';
import { useState } from 'react';

import { parsePrice, toDraftLine, type DraftLine } from './price-lines';

export type LinesState = {
  lines: DraftLine[];
  baseline: PriceLine[];
  dirty: boolean;
  selected: string[];
  select: (ids: string[]) => void;
  update: (id: string, value: string) => void;
  remove: (id: string) => void;
  apply: (lines: PriceLine[]) => void;
  reset: () => void;
};
export function usePriceLines(initial: PriceLine[]): LinesState {
  const [baseline, setBaseline] = useState(initial);
  const [lines, setLines] = useState(() => initial.map(toDraftLine));
  const [selected, select] = useState<string[]>([]);
  const prices = new Map(baseline.map(({ variantId, price }) => [variantId, price]));
  const dirty =
    lines.length !== baseline.length ||
    lines.some(({ variantId, value }) => prices.get(variantId) !== parsePrice(value));

  function update(id: string, value: string): void {
    setLines((rows) => rows.map((line) => (line.variantId === id ? { ...line, value } : line)));
  }
  function remove(id: string): void {
    setLines((rows) => rows.filter(({ variantId }) => variantId !== id));
    select((ids) => ids.filter((selectedId) => selectedId !== id));
  }
  function apply(next: PriceLine[]): void {
    setLines((rows) => {
      const byId = new Map(rows.map((line) => [line.variantId, line]));
      for (const line of next) {
        byId.set(line.variantId, toDraftLine(line));
      }
      return [...byId.values()];
    });
  }
  function reset(): void {
    setBaseline(
      lines.flatMap(({ value, ...variant }) => {
        const price = parsePrice(value);
        return price === null ? [] : [{ ...variant, price }];
      }),
    );
    select([]);
  }
  return { lines, baseline, dirty, selected, select, update, remove, apply, reset };
}
