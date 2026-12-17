import { randomUUID } from 'node:crypto';

import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  type AuthUser,
  type LoginRequest,
  type LoginResponse,
  type RefreshRequest,
  type RefreshResponse,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

import { AUTH_CONFIG, type AuthConfig } from './auth.config';
import { MS_PER_SECOND } from './auth.constants';
import { toAuthUser } from './auth.mapper';
import { AuthRepository } from './auth.repository';
import { type AuthContext, type AuthStore } from './auth.types';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';

type SessionTokens = Pick<RefreshResponse, 'accessToken' | 'refreshToken' | 'expiresIn'>;

function unauthorized(code: keyof typeof ERROR_CODES, message: string): AppError {
  return new AppError(ERROR_CODES[code], message, { status: HttpStatus.UNAUTHORIZED });
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(AuthRepository) private readonly store: AuthStore,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async login(input: LoginRequest): Promise<LoginResponse> {
    const user = await this.store.findActiveUserByEmail(input.email);
    if (!user) {
      await this.passwords.spendVerifyTime(input.password);
      throw this.invalidCredentials();
    }
    const passwordOk = await this.passwords.verify(user.passwordHash, input.password);
    if (!passwordOk || user.status !== 'active') {
      throw this.invalidCredentials();
    }
    const context = await this.getContext(user.id);
    const session = await this.openSession(context, randomUUID());
    return { ...session, user: toAuthUser(context) };
  }

  async refresh(input: RefreshRequest): Promise<RefreshResponse> {
    const stored = await this.store.findRefreshTokenByHash(
      this.tokens.hashRefreshToken(input.refreshToken),
    );
    if (!stored) {
      throw unauthorized('AUTH_TOKEN_INVALID', 'Invalid refresh token');
    }
    if (stored.revokedAt) {
      // A revoked token showing up again means it leaked. Kill the whole login chain.
      await this.store.revokeFamily(stored.familyId);
      throw unauthorized('AUTH_TOKEN_REVOKED', 'Refresh token revoked');
    }
    if (stored.expiresAt.getTime() <= Date.now()) {
      throw unauthorized('AUTH_TOKEN_EXPIRED', 'Refresh token expired');
    }
    const context = await this.store.findContext(stored.userId);
    if (!context) {
      throw unauthorized('AUTH_TOKEN_INVALID', 'Invalid refresh token');
    }
    return this.rotateSession(context, stored.id, stored.familyId);
  }

  /** Idempotent: an unknown or already revoked token is not an error. */
  async logout(input: RefreshRequest): Promise<void> {
    const stored = await this.store.findRefreshTokenByHash(
      this.tokens.hashRefreshToken(input.refreshToken),
    );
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

  private invalidCredentials(): AppError {
    return unauthorized('AUTH_INVALID_CREDENTIALS', 'Invalid email or password');
  }

  private async openSession(context: AuthContext, familyId: string): Promise<SessionTokens> {
    const refresh = this.tokens.createRefreshToken();
    await this.store.createRefreshToken({
      userId: context.userId,
      familyId,
      tokenHash: refresh.hash,
      expiresAt: this.refreshExpiry(),
    });
    return this.sessionTokens(context, refresh.token);
  }

  private async rotateSession(
    context: AuthContext,
    oldTokenId: string,
    familyId: string,
  ): Promise<SessionTokens> {
    const refresh = this.tokens.createRefreshToken();
    const rotated = await this.store.rotateRefreshToken(oldTokenId, {
      userId: context.userId,
      familyId,
      tokenHash: refresh.hash,
      expiresAt: this.refreshExpiry(),
    });
    if (!rotated) {
      // Two requests used the same token: treat it as reuse.
      await this.store.revokeFamily(familyId);
      throw unauthorized('AUTH_TOKEN_REVOKED', 'Refresh token revoked');
    }
    return this.sessionTokens(context, refresh.token);
  }

  private async sessionTokens(context: AuthContext, refreshToken: string): Promise<SessionTokens> {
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
