import {
  createParamDecorator,
  HttpStatus,
  SetMetadata,
  type CustomDecorator,
  type ExecutionContext,
} from '@nestjs/common';
import { ERROR_CODES, type PermissionKey } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

import { IS_PUBLIC_KEY, PERMISSIONS_KEY } from './auth.constants';
import { type AuthContext, type AuthenticatedRequest } from './auth.types';

/** Opts a route out of authentication. Every other route requires a valid access token. */
export function Public(): CustomDecorator {
  return SetMetadata(IS_PUBLIC_KEY, true);
}

/** Requires the caller to hold every listed permission (in any branch). */
export function RequirePermission(...permissions: PermissionKey[]): CustomDecorator {
  return SetMetadata(PERMISSIONS_KEY, permissions);
}

/** The authenticated caller. Only available on routes that are not `@Public()`. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthContext => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.auth) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED, 'Authentication required', {
        status: HttpStatus.UNAUTHORIZED,
      });
    }
    return request.auth;
  },
);
