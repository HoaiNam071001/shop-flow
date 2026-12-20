import { type TableQr } from '@shopflow/contracts';

import { TableQrStore } from '@/modules/pos/table-qr.types';

import { type PosWorld } from './pos-world';

/** Tokens and QR switches live here; the tables themselves come from the shared world. */
export class MemoryTableQrStore extends TableQrStore {
  private readonly tokens = new Map<string, string>();
  private readonly enabled = new Set<string>();

  constructor(private readonly world: PosWorld) {
    super();
  }

  isEnabled(organizationId: string, branchId: string): Promise<boolean | null> {
    const known = this.world.organizationOf(branchId) === organizationId;
    return Promise.resolve(known ? this.enabled.has(branchId) : null);
  }

  setEnabled(_organizationId: string, branchId: string, enabled: boolean): Promise<void> {
    if (enabled) {
      this.enabled.add(branchId);
    } else {
      this.enabled.delete(branchId);
    }
    return Promise.resolve();
  }

  list(
    organizationId: string,
    branchId: string,
    page: { after?: string; take: number },
  ): Promise<TableQr[]> {
    const rows = this.world.tables
      .filter(
        (t) =>
          t.organizationId === organizationId &&
          t.branchId === branchId &&
          t.isActive &&
          (page.after === undefined || t.id > page.after),
      )
      .sort((a, b) => a.id.localeCompare(b.id))
      .slice(0, page.take);
    return Promise.resolve(
      rows.map((t) => ({
        id: t.id,
        code: t.code,
        zone: t.zone,
        token: this.tokens.get(t.id) ?? null,
      })),
    );
  }

  issue(
    organizationId: string,
    branchId: string,
    id: string,
    token: string,
  ): Promise<{ hadToken: boolean } | null> {
    const table = this.world.tables.find(
      (t) =>
        t.id === id && t.organizationId === organizationId && t.branchId === branchId && t.isActive,
    );
    if (!table) {
      return Promise.resolve(null);
    }
    const hadToken = this.tokens.has(id);
    this.tokens.set(id, token);
    return Promise.resolve({ hadToken });
  }
}
