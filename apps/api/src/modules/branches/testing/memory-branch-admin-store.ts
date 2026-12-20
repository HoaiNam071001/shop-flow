import {
  DEFAULT_ORDER_FLOW,
  DEFAULT_SHIFTS_ENABLED,
  type BranchDetail,
  type CreateBranch,
  type UpdateBranch,
} from '@shopflow/contracts';

import {
  BranchAdminStore,
  type BranchAdminFilter,
  type BranchRef,
} from '@/modules/branches/branch-admin.types';
import { nextTestId } from '@/modules/catalog/testing/test-ids';

type Stored = BranchDetail & { organizationId: string; openOrders: number };

/** In-memory A50 store for HTTP tests. `openOrders` and `codeLocked` are set by the test. */
export class MemoryBranchAdminStore extends BranchAdminStore {
  readonly rows: Stored[] = [];

  seed({
    orderFlow = structuredClone(DEFAULT_ORDER_FLOW),
    shiftsEnabled = DEFAULT_SHIFTS_ENABLED,
    ...row
  }: Partial<Stored> & Pick<Stored, 'id' | 'code' | 'organizationId'>): void {
    this.rows.push({
      name: row.code,
      timezone: 'Asia/Ho_Chi_Minh',
      pricesIncludeTax: true,
      orderFlow,
      shiftsEnabled,
      address: null,
      businessDayCutoff: '04:00',
      openingHours: null,
      isActive: true,
      codeLocked: false,
      openOrders: 0,
      ...row,
    });
  }

  list(filter: BranchAdminFilter): Promise<BranchDetail[]> {
    const q = filter.q?.toLowerCase();
    const rows = this.rows
      .filter((row) => row.organizationId === filter.organizationId)
      .filter((row) => filter.scope.kind === 'all' || filter.scope.branchIds.includes(row.id))
      .filter((row) => filter.status === 'all' || row.isActive === (filter.status === 'active'))
      .filter(
        (row) => !q || `${row.code} ${row.name} ${row.address ?? ''}`.toLowerCase().includes(q),
      )
      .filter((row) => filter.afterCode === undefined || row.code > filter.afterCode)
      .sort((a, b) => a.code.localeCompare(b.code))
      .slice(0, filter.take);
    return Promise.resolve(rows.map(toDetail));
  }

  /** Changes a seeded branch, for example to give it open orders. */
  patch(id: string, changes: Partial<Stored>): void {
    Object.assign(required(this.rows.find((row) => row.id === id)), changes);
  }

  find(organizationId: string, id: string): Promise<BranchDetail | undefined> {
    const row = this.get(organizationId, id);
    return Promise.resolve(row ? toDetail(row) : undefined);
  }

  findByCode(organizationId: string, code: string): Promise<BranchRef | undefined> {
    const row = this.rows.find(
      (item) => item.organizationId === organizationId && item.code === code,
    );
    return Promise.resolve(row ? { id: row.id, code: row.code, name: row.name } : undefined);
  }

  create(organizationId: string, input: CreateBranch): Promise<BranchDetail> {
    const id = nextTestId();
    this.seed({
      ...input,
      id,
      organizationId,
      address: input.address === '' ? null : input.address,
    });
    return this.find(organizationId, id).then(required);
  }

  update(organizationId: string, id: string, input: UpdateBranch): Promise<BranchDetail> {
    const row = required(this.get(organizationId, id));
    Object.assign(row, input);
    return Promise.resolve(toDetail(row));
  }

  setActive(organizationId: string, id: string, isActive: boolean): Promise<BranchDetail> {
    const row = required(this.get(organizationId, id));
    row.isActive = isActive;
    return Promise.resolve(toDetail(row));
  }

  countOpenOrders(organizationId: string, id: string): Promise<number> {
    return Promise.resolve(this.get(organizationId, id)?.openOrders ?? 0);
  }

  countActive(organizationId: string): Promise<number> {
    return Promise.resolve(
      this.rows.filter((row) => row.organizationId === organizationId && row.isActive).length,
    );
  }

  private get(organizationId: string, id: string): Stored | undefined {
    return this.rows.find((row) => row.organizationId === organizationId && row.id === id);
  }
}

function toDetail({ organizationId: _org, openOrders: _open, ...row }: Stored): BranchDetail {
  return { ...row };
}

function required<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new Error('Missing test branch');
  }
  return value;
}
