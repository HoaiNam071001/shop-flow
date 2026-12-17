import { Injectable } from '@nestjs/common';
import { permissionKeySchema, type PermissionKey } from '@shopflow/contracts';

import { PrismaService } from '@/prisma/prisma.service';

import {
  type AuthContext,
  type AuthStore,
  type LoginUser,
  type NewRefreshToken,
  type StoredRefreshToken,
} from './auth.types';
import { findUserByEmail } from './user-lookup';

@Injectable()
export class AuthRepository implements AuthStore {
  constructor(private readonly prisma: PrismaService) {}

  /** Includes locked users on purpose: the service rejects them after checking the password. */
  findLoginUserByEmail(email: string): Promise<LoginUser | null> {
    return findUserByEmail(this.prisma, email);
  }

  async findContext(userId: string): Promise<AuthContext | null> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null, status: 'active' },
      include: {
        userRoles: {
          include: { role: { include: { rolePermissions: { include: { permission: true } } } } },
        },
      },
    });
    if (!user) {
      return null;
    }
    return {
      userId: user.id,
      organizationId: user.organizationId,
      email: user.email,
      displayName: user.displayName,
      grants: user.userRoles.map((userRole) => ({
        roleKey: userRole.role.key,
        branchId: userRole.branchId,
        permissions: userRole.role.rolePermissions.flatMap((link) => {
          // Permissions are data. A key this build does not know is ignored, never granted.
          const parsed = permissionKeySchema.safeParse(link.permission.key);
          return parsed.success ? [parsed.data satisfies PermissionKey] : [];
        }),
      })),
    };
  }

  async createRefreshToken(token: NewRefreshToken): Promise<void> {
    await this.prisma.refreshToken.create({ data: token });
  }

  async findRefreshTokenByHash(tokenHash: string): Promise<StoredRefreshToken | null> {
    const found = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { organizationId: true } } },
    });
    if (!found) {
      return null;
    }
    const { user, ...token } = found;
    return { ...token, organizationId: user.organizationId };
  }

  async rotateRefreshToken(oldId: string, next: NewRefreshToken): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: { id: oldId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      if (revoked.count === 0) {
        return false;
      }
      await tx.refreshToken.create({ data: next });
      return true;
    });
  }

  async hasActiveRefreshToken(familyId: string, now: Date): Promise<boolean> {
    const found = await this.prisma.refreshToken.findFirst({
      where: { familyId, revokedAt: null, expiresAt: { gt: now } },
      select: { id: true },
    });
    return found !== null;
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
