import type { FloorCell, FloorDecor } from '@shopflow/contracts';

import { cellKey, type FloorTable, type FloorZone } from './floor-geometry';

export type FloorPiece = FloorTable | FloorDecor;

export function updateZone(zones: FloorZone[], index: number, zone: FloorZone): FloorZone[] {
  return zones.map((item, i) => (i === index ? zone : item));
}

export function movePiece(zone: FloorZone, piece: FloorPiece, cells: FloorCell[]): FloorZone {
  return {
    ...zone,
    tables: zone.tables.map((table) => (table === piece ? { ...table, cells } : table)),
    decor: zone.decor.map((item) => (item === piece ? { ...item, cells } : item)),
  };
}

export function eraseCells(zone: FloorZone, cells: FloorCell[]): FloorZone {
  const erased = new Set(cells.map(cellKey));
  function trim<T extends FloorPiece>(pieces: T[]): T[] {
    return pieces
      .map((piece) => ({
        ...piece,
        cells: piece.cells.filter((cell) => !erased.has(cellKey(cell))),
      }))
      .filter((piece) => piece.cells.length > 0);
  }
  return { ...zone, tables: trim(zone.tables), decor: trim(zone.decor) };
}

export function withTable(
  zones: FloorZone[],
  edit: { from: number; to: number; selected?: FloorTable; table: FloorTable },
): FloorZone[] {
  return zones.map((zone, index) => {
    const tables =
      index === edit.from ? zone.tables.filter((table) => table !== edit.selected) : zone.tables;
    if (index === edit.to) {
      return { ...zone, tables: [...tables, edit.table] };
    }
    return tables === zone.tables ? zone : { ...zone, tables };
  });
}
