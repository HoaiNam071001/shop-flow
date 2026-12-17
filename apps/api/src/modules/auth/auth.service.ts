import { randomUUID } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import {
  type AuthUser,
  type LoginRequest,
  type LoginResponse,
  type RefreshRequest,
  type RefreshResponse,
} from '@shopflow/contracts';

import { AUDIT_ACTIONS, AuditService } from '@/modules/audit';

import { unauthorized } from './auth.errors';
import { toAuthUser } from './auth.mapper';
import { AuthRepository } from './auth.repository';
import {
  type AuthContext,
  type AuthStore,
  type RequestMeta,
  type StoredRefreshToken,
} from './auth.types';
import { PasswordService } from './password.service';
import { SessionService } from './session.service';

@Injectable()
export class AuthService {
  constructor(
    @Inject(AuthRepository) private readonly store: AuthStore,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
  ) {}

  async login(input: LoginRequest, meta: RequestMeta): Promise<LoginResponse> {
    const user = await this.store.findLoginUserByEmail(input.email);
    if (!user) {
      await this.passwords.spendVerifyTime(input.password);
      throw this.invalidCredentials();
    }
    const passwordOk = await this.passwords.verify(user.passwordHash, input.password);
    if (!passwordOk || user.status !== 'active') {
      await this.audit.record({
        organizationId: user.organizationId,
        action: AUDIT_ACTIONS.AUTH_LOGIN_FAILED,
        resourceType: 'user',
        resourceId: user.id,
        requestId: meta.requestId,
      });
      throw this.invalidCredentials();
    }
    const context = await this.getContext(user.id);
    const session = await this.sessions.open(context, randomUUID());
    await this.audit.record({
      organizationId: context.organizationId,
      actorId: context.userId,
      action: AUDIT_ACTIONS.AUTH_LOGIN,
      resourceType: 'user',
      resourceId: context.userId,
      requestId: meta.requestId,
    });
    return { ...session, user: toAuthUser(context) };
  }

  async refresh(input: RefreshRequest, meta: RequestMeta): Promise<RefreshResponse> {
    const stored = await this.sessions.findStored(input.refreshToken);
    if (!stored) {
      throw unauthorized('AUTH_TOKEN_INVALID', 'Invalid refresh token');
    }
    if (stored.revokedAt) {
      return this.replayed(stored, stored.revokedAt, meta);
    }
    if (stored.expiresAt.getTime() <= Date.now()) {
      throw unauthorized('AUTH_TOKEN_EXPIRED', 'Refresh token expired');
    }
    const context = await this.store.findContext(stored.userId);
    if (!context) {
      throw unauthorized('AUTH_TOKEN_INVALID', 'Invalid refresh token');
    }
    const session = await this.sessions.rotate(context, stored);
    // Losing the rotation means another request spent this token an instant ago.
    return session ?? this.replayed(stored, new Date(), meta);
  }

  /**
   * A spent refresh token came back. Right after a rotation that is normal (a second tab, or a
   * response lost on a bad connection), so the chain continues with a fresh token. Otherwise it
   * means the token leaked: revoke the whole chain.
   */
  private async replayed(
    stored: StoredRefreshToken,
    spentAt: Date,
    meta: RequestMeta,
  ): Promise<RefreshResponse> {
    const context = await this.store.findContext(stored.userId);
    if (!context || !(await this.sessions.isReplayWithinGrace(stored, spentAt))) {
      throw await this.reuseDetected(stored, meta);
    }
    await this.audit.record({
      organizationId: stored.organizationId,
      actorId: stored.userId,
      action: AUDIT_ACTIONS.AUTH_REFRESH_GRACE,
      resourceType: 'user',
      resourceId: stored.userId,
      requestId: meta.requestId,
    });
    return this.sessions.open(context, stored.familyId);
  }

  /** Idempotent: an unknown or already revoked token is not an error. */
  async logout(input: RefreshRequest): Promise<void> {
    const stored = await this.sessions.findStored(input.refreshToken);
    if (stored) {
      await this.store.revokeFamily(stored.familyId);
    }
  }

  async getContext(userId: string): Promise<AuthContext> {
    const context = await this.store.findContext(userId);
    if (!context) {
      throw unauthorized('UNAUTHENTICATED', 'Account is unavailable');
    }
    return context;
  }

  profile(auth: AuthContext): AuthUser {
    return toAuthUser(auth);
  }

  private invalidCredentials(): ReturnType<typeof unauthorized> {
    return unauthorized('AUTH_INVALID_CREDENTIALS', 'Invalid email or password');
  }

  /** A revoked token coming back means it leaked. Kill the whole login chain and leave a trace. */
  private async reuseDetected(
    stored: StoredRefreshToken,
    meta: RequestMeta,
  ): Promise<ReturnType<typeof unauthorized>> {
    await this.store.revokeFamily(stored.familyId);
    await this.audit.record({
      organizationId: stored.organizationId,
      actorId: stored.userId,
      action: AUDIT_ACTIONS.AUTH_REFRESH_REUSE,
      resourceType: 'user',
      resourceId: stored.userId,
      requestId: meta.requestId,
    });
    return unauthorized('AUTH_TOKEN_REVOKED', 'Refresh token revoked');
  }
}
