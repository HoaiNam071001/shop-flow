import {
  KITCHEN_SETUP_CONFLICTS,
  PRINTERS_PER_BRANCH_MAX,
  type KitchenSetup,
  type PrinterInput,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { AUDIT_ACTIONS } from '@/modules/audit';

import { notFound, setupConflict } from './kitchen-errors';
import { type KitchenWrite, recordChange } from './kitchen-write';

const RESOURCE = 'printer';
const NAME_TAKEN = 'A printer with this name already exists in the branch';

function printerOf(before: KitchenSetup, id: string): KitchenSetup['printers'][number] {
  const printer = before.printers.find((item) => item.id === id);
  if (!printer) {
    throw notFound('Printer');
  }
  return printer;
}

function checkName(before: KitchenSetup, name: string, id?: string): void {
  const key = name.toLocaleLowerCase('vi');
  if (before.printers.some((item) => item.id !== id && item.name.toLocaleLowerCase('vi') === key)) {
    throw setupConflict(NAME_TAKEN, KITCHEN_SETUP_CONFLICTS.nameTaken);
  }
}

export async function createPrinter(
  write: KitchenWrite,
  before: KitchenSetup,
  input: PrinterInput,
): Promise<void> {
  if (before.printers.length >= PRINTERS_PER_BRANCH_MAX) {
    throw setupConflict('The branch has too many printers', KITCHEN_SETUP_CONFLICTS.limit);
  }
  checkName(before, input.name);
  const { tx, scope } = write;
  const created = await orConflict(
    tx.printer.create({ data: { ...scope, ...input }, select: { id: true } }),
    NAME_TAKEN,
  );
  await recordChange(write, {
    action: AUDIT_ACTIONS.PRINTER_CREATED,
    resourceType: RESOURCE,
    resourceId: created.id,
    after: input,
  });
}

export async function updatePrinter(
  write: KitchenWrite,
  before: KitchenSetup,
  id: string,
  input: PrinterInput,
): Promise<void> {
  const previous = printerOf(before, id);
  checkName(before, input.name, id);
  const { tx, scope } = write;
  await orConflict(
    tx.printer.update({ where: { id, ...scope }, data: input, select: { id: true } }),
    NAME_TAKEN,
  );
  await recordChange(write, {
    action: AUDIT_ACTIONS.PRINTER_UPDATED,
    resourceType: RESOURCE,
    resourceId: id,
    before: previous,
    after: input,
  });
}

/** A printer a station still prints to cannot go: the station must drop it first. */
export async function deletePrinter(
  write: KitchenWrite,
  before: KitchenSetup,
  id: string,
): Promise<void> {
  const previous = printerOf(before, id);
  if (before.stations.some((station) => station.printerId === id)) {
    throw setupConflict(
      'The printer is assigned to a station. Remove it from the station first.',
      KITCHEN_SETUP_CONFLICTS.printerInUse,
    );
  }
  const { tx, scope } = write;
  await tx.printer.delete({ where: { id, ...scope } });
  await recordChange(write, {
    action: AUDIT_ACTIONS.PRINTER_DELETED,
    resourceType: RESOURCE,
    resourceId: id,
    before: previous,
  });
}
