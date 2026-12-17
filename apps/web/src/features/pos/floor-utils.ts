import type { PosTable } from '@shopflow/contracts';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';
export function openOrder(id: string): void {
  window.location.hash = ROUTES.order(id);
}
export function zones(list: PosTable[]): [string, PosTable[]][] {
  const result = new Map<string, PosTable[]>();
  for (const table of list) {
    const name = table.zone ?? t('otherZone');
    result.set(name, [...(result.get(name) ?? []), table]);
  }
  return Array.from(result);
}
