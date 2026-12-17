import { HttpStatus, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

import { BEARER_PREFIX, IS_PUBLIC_KEY } from './auth.constants';
import { AuthService } from './auth.service';
import { type AuthenticatedRequest } from './auth.types';
import { TokenService } from './token.service';

function bearerToken(header: string | undefined): string | undefined {
  if (!header?.startsWith(BEARER_PREFIX)) {
    return undefined;
  }
  const token = header.slice(BEARER_PREFIX.length).trim();
  return token === '' ? undefined : token;
}

/** Global guard: every route needs a valid access token unless marked `@Public()`. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic === true) {
      return true;
    }
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = bearerToken(request.headers.authorization);
    if (!token) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED, 'Authentication required', {
        status: HttpStatus.UNAUTHORIZED,
      });
    }
    const claims = await this.tokens.verifyAccessToken(token);
    request.auth = await this.auth.getContext(claims.userId);
    return true;
  }
}
