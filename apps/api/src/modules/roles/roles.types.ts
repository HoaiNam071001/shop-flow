import { type PermissionKey } from '@shopflow/contracts';

/** A role as stored: its effective permissions, and how many people hold it. */
export type RoleRecord = {
  id: string;
  key: string;
  name: string;
  isSystem: boolean;
  userCount: number;
  permissions: PermissionKey[];
};

export type NewRole = { key: string; name: string; permissions: readonly PermissionKey[] };
export type RolePatch = { name?: string; permissions?: readonly PermissionKey[] };

/** Roles of one organization. Every method is limited to `organizationId`. */
export abstract class RoleStore {
  /** Ordered by id, which follows creation order: default roles first. */
  abstract list(
    organizationId: string,
    afterId: string | undefined,
    take: number,
  ): Promise<RoleRecord[]>;
  abstract find(organizationId: string, id: string): Promise<RoleRecord | undefined>;
  abstract names(organizationId: string): Promise<{ id: string; name: string }[]>;
  abstract create(organizationId: string, role: NewRole): Promise<RoleRecord>;
  abstract update(organizationId: string, id: string, patch: RolePatch): Promise<RoleRecord>;
  abstract remove(organizationId: string, id: string): Promise<void>;
}
