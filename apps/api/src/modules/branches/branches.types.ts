import { type Branch } from '@shopflow/contracts';

export type BranchFilter = {
  organizationId: string;
  /** null: every branch of the organization. */
  branchIds: readonly string[] | null;
  afterCode?: string;
  take: number;
};

/** Active branches of one organization, ordered by code. */
export abstract class BranchStore {
  abstract list(filter: BranchFilter): Promise<Branch[]>;
}
