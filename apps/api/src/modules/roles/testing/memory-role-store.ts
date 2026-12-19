import { type PermissionKey } from '@shopflow/contracts';

import { nextTestId } from '@/modules/catalog/testing/test-ids';
import {
  RoleStore,
  type NewRole,
  type RolePatch,
  type RoleRecord,
} from '@/modules/roles/roles.types';

type Stored = RoleRecord & { organizationId: string };

/** In-memory A41 store for HTTP tests. */
export class MemoryRoleStore extends RoleStore {
  readonly rows: Stored[] = [];

  seed(
    organizationId: string,
    row: Partial<RoleRecord> & Pick<RoleRecord, 'key' | 'name'>,
  ): RoleRecord {
    const stored: Stored = {
      id: nextTestId(),
      isSystem: false,
      userCount: 0,
      permissions: [],
      organizationId,
      ...row,
    };
    this.rows.push(stored);
    return strip(stored);
  }

  list(organizationId: string, afterId: string | undefined, take: number): Promise<RoleRecord[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => row.organizationId === organizationId)
        .filter((row) => afterId === undefined || row.id > afterId)
        .sort((a, b) => a.id.localeCompare(b.id))
        .slice(0, take)
        .map(strip),
    );
  }

  find(organizationId: string, id: string): Promise<RoleRecord | undefined> {
    const row = this.get(organizationId, id);
    return Promise.resolve(row ? strip(row) : undefined);
  }

  names(organizationId: string): Promise<{ id: string; name: string }[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => row.organizationId === organizationId)
        .map(({ id, name }) => ({ id, name })),
    );
  }

  create(organizationId: string, role: NewRole): Promise<RoleRecord> {
    return Promise.resolve(
      this.seed(organizationId, { ...role, permissions: [...role.permissions] }),
    );
  }

  update(organizationId: string, id: string, patch: RolePatch): Promise<RoleRecord> {
    const row = this.get(organizationId, id);
    if (!row) {
      throw new Error('missing role');
    }
    const permissions: PermissionKey[] = patch.permissions
      ? [...patch.permissions]
      : row.permissions;
    Object.assign(row, { ...patch, permissions });
    return Promise.resolve(strip(row));
  }

  remove(organizationId: string, id: string): Promise<void> {
    const index = this.rows.findIndex(
      (row) => row.id === id && row.organizationId === organizationId,
    );
    this.rows.splice(index, 1);
    return Promise.resolve();
  }

  private get(organizationId: string, id: string): Stored | undefined {
    return this.rows.find((row) => row.id === id && row.organizationId === organizationId);
  }
}

function strip({ organizationId: _organizationId, ...record }: Stored): RoleRecord {
  return record;
}
