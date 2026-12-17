import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  PERMISSIONS,
  type CreateStation,
  type CursorQuery,
  type PermissionKey,
  type Station,
  type UpdateStation,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

import { StationStore } from './stations.types';

export type StationPage = { items: Station[]; nextCursor: string | null };

const notFound = (what: string): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, `${what} not found`, { status: HttpStatus.NOT_FOUND });

/** Stations of a branch: kitchen staff read them, branch managers change them. */
@Injectable()
export class StationsService {
  constructor(private readonly store: StationStore) {}

  async list(auth: AuthContext, branchId: string, query: CursorQuery): Promise<StationPage> {
    await this.assertBranch(auth, branchId, PERMISSIONS.KITCHEN_VIEW);
    const rows = await this.store.list(auth.organizationId, branchId, {
      after: query.cursor,
      take: query.limit + 1,
    });
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > query.limit && last ? last.id : null };
  }

  async create(auth: AuthContext, branchId: string, input: CreateStation): Promise<Station> {
    await this.assertBranch(auth, branchId, PERMISSIONS.BRANCH_MANAGE);
    return this.store.create(auth.organizationId, branchId, input);
  }

  async update(
    auth: AuthContext,
    branchId: string,
    id: string,
    input: UpdateStation,
  ): Promise<Station> {
    await this.assertBranch(auth, branchId, PERMISSIONS.BRANCH_MANAGE);
    const station = await this.store.update(auth.organizationId, branchId, id, input);
    if (!station) {
      throw notFound('Station');
    }
    return station;
  }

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
