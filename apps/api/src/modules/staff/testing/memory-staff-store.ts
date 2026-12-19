import { type Staff, type StaffStatus } from '@shopflow/contracts';

import { nextTestId } from '@/modules/catalog/testing/test-ids';
import {
  StaffStore,
  type NewStaff,
  type StaffFilter,
  type StaffPatch,
} from '@/modules/staff/staff.types';

type Stored = Staff & { organizationId: string; passwordHash: string; sessionsEnded: number };

export const OWNER_ROLE_ID = '0198c000-0000-7000-8000-000000000001';
export const KNOWN_ROLE_ID = '0198c000-0000-7000-8000-000000000002';
export const KNOWN_BRANCH_ID = '0198b000-0000-7000-8000-000000000001';

/** In-memory A40 store for HTTP tests. One owner role and one other role exist in every org. */
export class MemoryStaffStore extends StaffStore {
  readonly rows: Stored[] = [];

  seed(organizationId: string, row: Partial<Stored> & Pick<Stored, 'name' | 'email'>): Staff {
    const stored: Stored = {
      id: nextTestId(),
      status: 'active',
      grants: [],
      passwordHash: 'x',
      sessionsEnded: 0,
      organizationId,
      ...row,
    };
    this.rows.push(stored);
    return toStaff(stored);
  }

  get(id: string): Stored {
    const row = this.rows.find((item) => item.id === id);
    if (!row) {
      throw new Error('missing staff');
    }
    return row;
  }

  list(filter: StaffFilter): Promise<Staff[]> {
    const q = filter.q?.toLowerCase();
    return Promise.resolve(
      this.rows
        .filter((row) => row.organizationId === filter.organizationId)
        .filter((row) => filter.status === 'all' || row.status === filter.status)
        .filter(
          (row) =>
            filter.branchId === undefined ||
            row.grants.some((g) => g.branchId === null || g.branchId === filter.branchId),
        )
        .filter((row) => !q || `${row.name} ${row.email}`.toLowerCase().includes(q))
        .filter((row) => filter.afterId === undefined || row.id > filter.afterId)
        .sort((a, b) => a.id.localeCompare(b.id))
        .slice(0, filter.take)
        .map(toStaff),
    );
  }

  find(organizationId: string, id: string): Promise<Staff | undefined> {
    const row = this.rows.find((r) => r.id === id && r.organizationId === organizationId);
    return Promise.resolve(row ? toStaff(row) : undefined);
  }

  findByEmail(organizationId: string, email: string): Promise<Staff | undefined> {
    const row = this.rows.find(
      (r) => r.organizationId === organizationId && r.email.toLowerCase() === email.toLowerCase(),
    );
    return Promise.resolve(row ? toStaff(row) : undefined);
  }

  create(organizationId: string, input: NewStaff): Promise<Staff> {
    return Promise.resolve(
      this.seed(organizationId, {
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        grants: input.grants.map((grant) => ({
          ...grant,
          roleName: grant.roleId === OWNER_ROLE_ID ? 'Chủ' : 'Thu ngân',
          branchName: grant.branchId === null ? null : 'CN Trung tâm',
        })),
      }),
    );
  }

  update(_organizationId: string, id: string, patch: StaffPatch): Promise<Staff> {
    const row = this.get(id);
    if (patch.name !== undefined) {
      row.name = patch.name;
    }
    if (patch.grants) {
      row.grants = patch.grants.map((grant) => ({
        ...grant,
        roleName: grant.roleId === OWNER_ROLE_ID ? 'Chủ' : 'Thu ngân',
        branchName: grant.branchId === null ? null : 'CN Trung tâm',
      }));
    }
    return Promise.resolve(toStaff(row));
  }

  setStatus(_organizationId: string, id: string, status: StaffStatus): Promise<Staff> {
    const row = this.get(id);
    row.status = status;
    if (status === 'locked') {
      row.sessionsEnded += 1;
    }
    return Promise.resolve(toStaff(row));
  }

  setPassword(_organizationId: string, id: string, passwordHash: string): Promise<void> {
    const row = this.get(id);
    row.passwordHash = passwordHash;
    row.sessionsEnded += 1;
    return Promise.resolve();
  }

  ownerRoleId(): Promise<string | undefined> {
    return Promise.resolve(OWNER_ROLE_ID);
  }

  countOtherOwners(organizationId: string, exceptId: string): Promise<number> {
    return Promise.resolve(
      this.rows.filter(
        (row) =>
          row.organizationId === organizationId &&
          row.id !== exceptId &&
          row.status === 'active' &&
          row.grants.some((g) => g.branchId === null && g.roleId === OWNER_ROLE_ID),
      ).length,
    );
  }

  countUnknownRefs(
    _organizationId: string,
    refs: { roleIds: readonly string[]; branchIds: readonly string[] },
  ): Promise<number> {
    const known = new Set([OWNER_ROLE_ID, KNOWN_ROLE_ID, KNOWN_BRANCH_ID]);
    const wanted = new Set([...refs.roleIds, ...refs.branchIds]);
    return Promise.resolve([...wanted].filter((id) => !known.has(id)).length);
  }
}

function toStaff({
  organizationId: _o,
  passwordHash: _p,
  sessionsEnded: _s,
  ...staff
}: Stored): Staff {
  return staff;
}
