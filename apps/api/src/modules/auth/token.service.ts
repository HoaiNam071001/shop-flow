import { createHash, randomBytes } from 'node:crypto';

import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { JwtService, TokenExpiredError } from '@nestjs/jwt';
import { ERROR_CODES } from '@shopflow/contracts';
import { z } from 'zod';

import { AppError } from '@/common/errors/app-error';

import { AUTH_CONFIG, type AuthConfig } from './auth.config';
import { ACCESS_TOKEN_ALGORITHM, ACCESS_TOKEN_TYPE, REFRESH_TOKEN_BYTES } from './auth.constants';
import { type AccessClaims } from './auth.types';

const accessPayloadSchema = z.object({
  sub: z.string().uuid(),
  org: z.string().uuid(),
  typ: z.literal(ACCESS_TOKEN_TYPE),
});

export type IssuedRefreshToken = { token: string; hash: string };

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  signAccessToken(claims: AccessClaims): Promise<string> {
    return this.jwt.signAsync(
      { org: claims.organizationId, typ: ACCESS_TOKEN_TYPE },
      {
        subject: claims.userId,
        secret: this.config.accessSecret,
        expiresIn: this.config.accessTtlSeconds,
        algorithm: ACCESS_TOKEN_ALGORITHM,
      },
    );
  }

  /** Throws AUTH_TOKEN_EXPIRED or AUTH_TOKEN_INVALID; never returns unverified claims. */
  async verifyAccessToken(token: string): Promise<AccessClaims> {
    let payload: unknown;
    try {
      payload = await this.jwt.verifyAsync(token, {
        secret: this.config.accessSecret,
        algorithms: [ACCESS_TOKEN_ALGORITHM],
      });
    } catch (error) {
      if (error instanceof TokenExpiredError) {
        throw new AppError(ERROR_CODES.AUTH_TOKEN_EXPIRED, 'Access token expired', {
          status: HttpStatus.UNAUTHORIZED,
          cause: error,
        });
      }
      throw new AppError(ERROR_CODES.AUTH_TOKEN_INVALID, 'Invalid access token', {
        status: HttpStatus.UNAUTHORIZED,
        cause: error,
      });
    }
    const parsed = accessPayloadSchema.safeParse(payload);
    if (!parsed.success) {
      throw new AppError(ERROR_CODES.AUTH_TOKEN_INVALID, 'Invalid access token', {
        status: HttpStatus.UNAUTHORIZED,
      });
    }
    return { userId: parsed.data.sub, organizationId: parsed.data.org };
  }

  /** Random opaque token. Only its hash is stored, so a database leak cannot be replayed. */
  createRefreshToken(): IssuedRefreshToken {
    const token = randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
    return { token, hash: this.hashRefreshToken(token) };
  }

  hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
