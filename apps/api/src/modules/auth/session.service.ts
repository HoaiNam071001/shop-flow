import { Inject, Injectable } from '@nestjs/common';

import { AUTH_CONFIG, type AuthConfig } from './auth.config';
import { MS_PER_SECOND } from './auth.constants';
import { AuthRepository } from './auth.repository';
import {
  type AuthContext,
  type AuthStore,
  type SessionTokens,
  type StoredRefreshToken,
} from './auth.types';
import { TokenService } from './token.service';

/** Issues and rotates the access + refresh token pair for one login chain (a "family"). */
@Injectable()
export class SessionService {
  constructor(
    @Inject(AuthRepository) private readonly store: AuthStore,
    private readonly tokens: TokenService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  /** Looks a presented refresh token up by its hash. The token itself is never stored. */
  findStored(refreshToken: string): Promise<StoredRefreshToken | null> {
    return this.store.findRefreshTokenByHash(this.tokens.hashRefreshToken(refreshToken));
  }

  async open(context: AuthContext, familyId: string): Promise<SessionTokens> {
    const refresh = this.tokens.createRefreshToken();
    await this.store.createRefreshToken({
      userId: context.userId,
      familyId,
      tokenHash: refresh.hash,
      expiresAt: this.refreshExpiry(),
    });
    return this.issue(context, refresh.token);
  }

  /** Null when `previous` was already used, which the caller must treat as token theft. */
  async rotate(
    context: AuthContext,
    previous: Pick<StoredRefreshToken, 'id' | 'familyId'>,
  ): Promise<SessionTokens | null> {
    const refresh = this.tokens.createRefreshToken();
    const rotated = await this.store.rotateRefreshToken(previous.id, {
      userId: context.userId,
      familyId: previous.familyId,
      tokenHash: refresh.hash,
      expiresAt: this.refreshExpiry(),
    });
    return rotated ? this.issue(context, refresh.token) : null;
  }

  /**
   * True when `stored` was spent only moments ago AND its login chain is still alive. A chain
   * that was revoked (logout, earlier theft detection) has no live token, so a replay after that
   * is never forgiven, however recent.
   */
  async isReplayWithinGrace(
    stored: Pick<StoredRefreshToken, 'familyId'>,
    spentAt: Date,
  ): Promise<boolean> {
    const graceMs = this.config.refreshReuseGraceSeconds * MS_PER_SECOND;
    if (Date.now() - spentAt.getTime() > graceMs) {
      return false;
    }
    return this.store.hasActiveRefreshToken(stored.familyId, new Date());
  }

  private async issue(context: AuthContext, refreshToken: string): Promise<SessionTokens> {
    const accessToken = await this.tokens.signAccessToken({
      userId: context.userId,
      organizationId: context.organizationId,
    });
    return { accessToken, refreshToken, expiresIn: this.config.accessTtlSeconds };
  }

  private refreshExpiry(): Date {
    return new Date(Date.now() + this.config.refreshTtlSeconds * MS_PER_SECOND);
  }
}
