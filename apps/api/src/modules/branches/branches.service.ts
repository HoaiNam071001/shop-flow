import { Injectable } from '@nestjs/common';
import { type CursorQuery } from '@shopflow/contracts';

import { type AuthContext } from '@/modules/auth';

import { BranchStore, type BranchListItem } from './branches.types';

export type BranchPage = { items: BranchListItem[]; nextCursor: string | null };

/**
 * Active branches the caller works in: every branch of the organization for an organization-wide
 * grant, otherwise the branches named by their grants. What they may do there is checked per action.
 */
@Injectable()
export class BranchesService {
  constructor(private readonly branches: BranchStore) {}

  async list(auth: AuthContext, query: CursorQuery): Promise<BranchPage> {
    const orgWide = auth.grants.some((grant) => grant.branchId === null);
    const named = auth.grants.flatMap((grant) => (grant.branchId === null ? [] : [grant.branchId]));
    const rows = await this.branches.list({
      organizationId: auth.organizationId,
      branchIds: orgWide ? null : named,
      afterCode: query.cursor,
      take: query.limit + 1,
    });
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > query.limit && last ? last.code : null };
  }
}
