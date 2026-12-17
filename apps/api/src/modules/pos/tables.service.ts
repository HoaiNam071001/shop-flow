import { Injectable } from '@nestjs/common';
import {
  PERMISSIONS,
  type CreateTable,
  type PermissionKey,
  type PosTable,
  type TableListQuery,
  type UpdateTable,
} from '@shopflow/contracts';

import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

import { notFound } from './order-errors';
import { TableStore } from './tables.types';

export type TablePage = { items: PosTable[]; nextCursor: string | null };

@Injectable()
export class TablesService {
  constructor(private readonly store: TableStore) {}

  async list(auth: AuthContext, branchId: string, query: TableListQuery): Promise<TablePage> {
    await this.assertBranch(auth, branchId, PERMISSIONS.TABLE_VIEW);
    const rows = await this.store.list(auth.organizationId, branchId, {
      after: query.cursor,
      take: query.limit + 1,
    });
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > query.limit && last ? last.id : null };
  }

  async create(auth: AuthContext, branchId: string, input: CreateTable): Promise<PosTable> {
    await this.assertBranch(auth, branchId, PERMISSIONS.BRANCH_MANAGE);
    return this.store.create(auth.organizationId, branchId, input);
  }

  async update(
    auth: AuthContext,
    branchId: string,
    id: string,
    input: UpdateTable,
  ): Promise<PosTable> {
    await this.assertBranch(auth, branchId, PERMISSIONS.BRANCH_MANAGE);
    const table = await this.store.update(auth.organizationId, branchId, id, input);
    if (!table) {
      throw notFound('Table');
    }
    return table;
  }

  /** A branch outside the caller's scope, or of another organization, is "not found". */
  private async assertBranch(
    auth: AuthContext,
    branchId: string,
    permission: PermissionKey,
  ): Promise<void> {
    const inScope = isBranchInScope(branchScopeFor(auth, permission), branchId);
    if (!inScope || !(await this.store.branchExists(auth.organizationId, branchId))) {
      throw notFound('Branch');
    }
  }
}
