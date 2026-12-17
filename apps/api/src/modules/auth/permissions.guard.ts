import { HttpStatus, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES, type PermissionKey } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

import { hasPermission } from './access-control';
import { PERMISSIONS_KEY } from './auth.constants';
import { type AuthenticatedRequest } from './auth.types';

/**
 * Global guard, runs after JwtAuthGuard. Enforces `@RequirePermission(...)` for the caller in any
 * branch. Branch-level limits are the handler's job: use `branchScopeFor` / `isBranchInScope`.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<PermissionKey[] | undefined>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required || required.length === 0) {
      return true;
    }
    const { auth } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!auth) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED, 'Authentication required', {
        status: HttpStatus.UNAUTHORIZED,
      });
    }
    if (!required.every((permission) => hasPermission(auth, permission))) {
      throw new AppError(ERROR_CODES.FORBIDDEN, 'You do not have permission to do this', {
        status: HttpStatus.FORBIDDEN,
      });
    }
    return true;
  }
}
