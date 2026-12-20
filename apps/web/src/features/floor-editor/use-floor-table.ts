import { zodResolver } from '@hookform/resolvers/zod';
import {
  FLOOR_DEFAULT_SEATS,
  floorTableFormSchema,
  type FloorCell,
  type FloorTableFormFields,
} from '@shopflow/contracts';
import { useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { t } from '@/i18n';

import { withTable } from './floor-changes';
import { conflict, rotate, type FloorTable, type FloorZone } from './floor-geometry';
import type { TableDraft } from './use-floor-pointer';

type Placement = { index: number; zone?: FloorZone; zones: FloorZone[] };
export type TableEditor = {
  draft?: TableDraft;
  form: UseFormReturn<FloorTableFormFields>;
  open: (cells: FloorCell[], table?: FloorTable) => void;
  clear: () => void;
  fold: (folded: boolean) => void;
  extend: (cells: FloorCell[]) => void;
  turn: () => void;
  prepare: (fields: FloorTableFormFields) => { zones: FloorZone[]; index: number } | undefined;
};

function duplicates(zones: FloorZone[], draft: TableDraft, code: string): boolean {
  return zones.some((zone) =>
    zone.tables.some((item) => item !== draft.table && item.code.trim().toUpperCase() === code),
  );
}

function prepareTable(
  { zone: zoneValue, ...fields }: FloorTableFormFields,
  { zones, index }: Placement,
  draft: TableDraft | undefined,
  form: TableEditor['form'],
): ReturnType<TableEditor['prepare']> {
  const target = Number(zoneValue);
  const destination = zones[target];
  if (!draft || !destination) {
    return undefined;
  }
  if (duplicates(zones, draft, fields.code)) {
    form.setError('code', { message: t('floor.duplicateCode') }, { shouldFocus: true });
    return undefined;
  }
  const blocked = conflict(destination, draft.cells, draft.table);
  if (blocked) {
    form.setError('root.placement', { message: t(blocked) });
    return undefined;
  }
  const next = withTable(zones, {
    from: index,
    to: target,
    selected: draft.table,
    table: {
      ...draft.table,
      key: draft.table?.key ?? draft.table?.id ?? crypto.randomUUID(),
      ...fields,
      cells: draft.cells,
    },
  });
  return { zones: next, index: target };
}

export function useFloorTable({ zone, index, zones }: Placement): TableEditor {
  const [draft, setDraft] = useState<TableDraft>();
  const form = useForm<FloorTableFormFields>({
    resolver: zodResolver(floorTableFormSchema),
    mode: 'onBlur',
    defaultValues: { code: '', seats: FLOOR_DEFAULT_SEATS, zone: String(index) },
  });
  function open(cells: FloorCell[], table?: FloorTable): void {
    form.reset({
      code: table?.code ?? '',
      seats: table?.seats ?? FLOOR_DEFAULT_SEATS,
      zone: String(index),
    });
    setDraft({ cells, table, folded: false });
  }

  function turn(): void {
    if (!zone || !draft) {
      return;
    }
    const cells = rotate(draft.cells);
    const blocked = conflict(zone, cells, draft.table);
    if (blocked) {
      form.setError('root.placement', { message: t(blocked) });
      return;
    }
    form.clearErrors('root.placement');
    setDraft({ ...draft, cells });
  }

  return {
    draft,
    form,
    open,
    prepare: (fields) => prepareTable(fields, { zones, index }, draft, form),
    turn,
    clear: () => {
      setDraft(undefined);
    },
    fold: (folded) => {
      setDraft((current) => (current ? { ...current, folded } : current));
    },
    extend: (cells) => {
      setDraft((current) => (current ? { ...current, cells, folded: false } : current));
    },
  };
}
