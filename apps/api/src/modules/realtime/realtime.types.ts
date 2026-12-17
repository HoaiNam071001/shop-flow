/** Whether a branch is an active branch of the organization. */
export abstract class RealtimeBranches {
  abstract exists(organizationId: string, branchId: string): Promise<boolean>;
}
