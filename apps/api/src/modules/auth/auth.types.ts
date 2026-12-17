import { type PermissionKey, type RefreshResponse } from '@shopflow/contracts';
import { type Request } from 'express';

/** One role granted to a user. `branchId = null` means the whole organization. */
export type Grant = {
  roleKey: string;
  branchId: string | null;
  permissions: readonly PermissionKey[];
};

/** Who is calling, loaded fresh from the database on every request so role changes apply at once. */
export type AuthContext = {
  userId: string;
  organizationId: string;
  email: string;
  displayName: string;
  grants: readonly Grant[];
};

export type AuthenticatedRequest = Request & { auth?: AuthContext };

/** Which branches a caller may touch for one permission. */
export type BranchScope = { kind: 'all' } | { kind: 'branches'; branchIds: readonly string[] };

export type AccessClaims = {
  userId: string;
  organizationId: string;
};

export type NewRefreshToken = {
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
};

export type StoredRefreshToken = NewRefreshToken & {
  id: string;
  /** The owner's organization, kept so security events can be audited without another query. */
  organizationId: string;
  revokedAt: Date | null;
};

export type SessionTokens = Pick<RefreshResponse, 'accessToken' | 'refreshToken' | 'expiresIn'>;

/** Per-request facts the service layer records but does not decide on. */
export type RequestMeta = { requestId?: string };

export type LoginUser = {
  id: string;
  organizationId: string;
  passwordHash: string;
  status: 'active' | 'locked';
};

/** What AuthService needs from storage. The Prisma repository implements it; tests fake it. */
export type AuthStore = {
  findLoginUserByEmail(email: string): Promise<LoginUser | null>;
  /** Null when the user is missing, deleted or locked. */
  findContext(userId: string): Promise<AuthContext | null>;
  createRefreshToken(token: NewRefreshToken): Promise<void>;
  findRefreshTokenByHash(tokenHash: string): Promise<StoredRefreshToken | null>;
  /** Revokes `oldId` and stores `next` atomically. False when `oldId` was already revoked. */
  rotateRefreshToken(oldId: string, next: NewRefreshToken): Promise<boolean>;
  revokeFamily(familyId: string): Promise<void>;
  /** True when the family still has a token that is neither revoked nor expired. */
  hasActiveRefreshToken(familyId: string, now: Date): Promise<boolean>;
};
