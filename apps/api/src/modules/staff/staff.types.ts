import {
  type Staff,
  type StaffGrantInput,
  type StaffStatus,
  type StaffStatusFilter,
} from '@shopflow/contracts';

export type StaffFilter = {
  organizationId: string;
  status: StaffStatusFilter;
  /** Staff with a role in this branch or in the whole organization. */
  branchId?: string;
  /** Matches name or email, case-insensitive. */
  q?: string;
  afterId?: string;
  take: number;
};

export type NewStaff = {
  name: string;
  email: string;
  passwordHash: string;
  grants: readonly StaffGrantInput[];
};

export type StaffPatch = { name?: string; grants?: readonly StaffGrantInput[] };

/** Accounts of one organization. Every method is limited to `organizationId`. */
export abstract class StaffStore {
  /** Ordered by id, which follows creation order. */
  abstract list(filter: StaffFilter): Promise<Staff[]>;
  abstract find(organizationId: string, id: string): Promise<Staff | undefined>;
  /** The live account that logs in with this email (case-insensitive), if any. */
  abstract findByEmail(organizationId: string, email: string): Promise<Staff | undefined>;
  abstract create(organizationId: string, input: NewStaff): Promise<Staff>;
  abstract update(organizationId: string, id: string, patch: StaffPatch): Promise<Staff>;
  /** Locking also ends every session of the account. */
  abstract setStatus(organizationId: string, id: string, status: StaffStatus): Promise<Staff>;
  /** Also ends every session of the account. */
  abstract setPassword(organizationId: string, id: string, passwordHash: string): Promise<void>;
  /** Id of the organization's owner role. */
  abstract ownerRoleId(organizationId: string): Promise<string | undefined>;
  /** Active accounts holding the owner role for the whole organization, except `exceptId`. */
  abstract countOtherOwners(organizationId: string, exceptId: string): Promise<number>;
  /** How many of these roles and branches do not exist in the organization. */
  abstract countUnknownRefs(
    organizationId: string,
    refs: { roleIds: readonly string[]; branchIds: readonly string[] },
  ): Promise<number>;
}
