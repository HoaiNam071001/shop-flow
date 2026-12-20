import { TABLE_QR_PRINT_MAX, type TableQr } from '@shopflow/contracts';
import { useMemo, useState } from 'react';

import { normalizeSearch } from '@/lib/normalize-search';

export const ALL_ZONES = 'all';
export const NO_ZONE = 'none';

export type QrSelection = {
  zone: string;
  search: string;
  setZone: (zone: string) => void;
  setSearch: (search: string) => void;
  visible: TableQr[];
  chosen: TableQr[];
  has: (id: string) => boolean;
  toggle: (id: string, on: boolean) => void;
  toggleVisible: (on: boolean) => void;
  allVisibleChosen: boolean;
  /** Chosen tables that have no QR yet. */
  missing: number;
  /** How many chosen tables are over the print limit. */
  over: number;
};

const byCode = (a: TableQr, b: TableQr): number =>
  a.code.localeCompare(b.code, 'vi', { numeric: true });

const zoneKey = (table: TableQr): string => table.zone ?? NO_ZONE;

function filterTables(tables: readonly TableQr[], zone: string, search: string): TableQr[] {
  const query = normalizeSearch(search);
  return tables
    .filter((table) => zone === ALL_ZONES || zoneKey(table) === zone)
    .filter((table) => normalizeSearch(table.code).includes(query))
    .sort(byCode);
}

/** Which tables are shown, which are chosen to print, and what blocks printing them. */
export function useQrSelection(tables: readonly TableQr[]): QrSelection {
  const [zone, setZone] = useState(ALL_ZONES);
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const visible = useMemo(() => filterTables(tables, zone, search), [tables, zone, search]);
  const chosen = useMemo(
    () => tables.filter((table) => picked.has(table.id)).sort(byCode),
    [tables, picked],
  );
  const toggleIds = (ids: readonly string[], on: boolean): void => {
    const next = new Set(picked);
    for (const id of ids) {
      if (on) {
        next.add(id);
      } else {
        next.delete(id);
      }
    }
    setPicked(next);
  };
  return {
    zone,
    search,
    setZone,
    setSearch,
    visible,
    chosen,
    has: (id) => picked.has(id),
    toggle: (id, on) => {
      toggleIds([id], on);
    },
    toggleVisible: (on) => {
      toggleIds(
        visible.map((table) => table.id),
        on,
      );
    },
    allVisibleChosen: visible.length > 0 && visible.every((table) => picked.has(table.id)),
    missing: chosen.filter((table) => table.token === null).length,
    over: Math.max(0, chosen.length - TABLE_QR_PRINT_MAX),
  };
}
