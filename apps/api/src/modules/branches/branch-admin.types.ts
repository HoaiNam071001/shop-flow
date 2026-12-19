import {
  type BranchDetail,
  type BranchStatusFilter,
  type CreateBranch,
  type UpdateBranch,
} from '@shopflow/contracts';

import { type BranchScope } from '@/modules/auth';

export type BranchAdminFilter = {
  organizationId: string;
  scope: BranchScope;
  status: BranchStatusFilter;
  /** Matches code, name or address, case-insensitive. */
  q?: string;
  afterCode?: string;
  take: number;
};

export type BranchRef = { id: string; code: string; name: string };

/** Branches of one organization as A50 manages them. Every method is limited to `organizationId`. */
export abstract class BranchAdminStore {
  /** Ordered by code. */
  abstract list(filter: BranchAdminFilter): Promise<BranchDetail[]>;
  abstract find(organizationId: string, id: string): Promise<BranchDetail | undefined>;
  abstract findByCode(organizationId: string, code: string): Promise<BranchRef | undefined>;
  abstract create(organizationId: string, input: CreateBranch): Promise<BranchDetail>;
  abstract update(organizationId: string, id: string, input: UpdateBranch): Promise<BranchDetail>;
  abstract setActive(organizationId: string, id: string, isActive: boolean): Promise<BranchDetail>;
  /** Orders of the branch that are not closed yet (paid or cancelled). */
  abstract countOpenOrders(organizationId: string, id: string): Promise<number>;
  abstract countActive(organizationId: string): Promise<number>;
}
