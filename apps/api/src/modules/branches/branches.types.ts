import { type branchSchema } from '@shopflow/contracts';
import { type z } from 'zod';

export type BranchListItem = z.output<typeof branchSchema>;

export type BranchFilter = {
  organizationId: string;
  /** null: every branch of the organization. */
  branchIds: readonly string[] | null;
  afterCode?: string;
  take: number;
};

/** Active branches of one organization, ordered by code. */
export abstract class BranchStore {
  abstract list(filter: BranchFilter): Promise<BranchListItem[]>;
}
