import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES, PERMISSIONS, type ProductScope } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

export function checkScopeWrite(auth: AuthContext, scope: ProductScope): void {
  const grant = branchScopeFor(auth, PERMISSIONS.CATALOG_MANAGE);
  if (grant.kind === 'all') {
    return;
  }
  if (scope.mode !== 'only' || !scope.branchIds.every((id) => isBranchInScope(grant, id))) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Resource not found', {
      status: HttpStatus.NOT_FOUND,
    });
  }
}

export function invalidScopeBranch(): AppError {
  return new AppError(ERROR_CODES.PRODUCT_SCOPE_BRANCH_INVALID, 'Branch is unavailable', {
    status: HttpStatus.NOT_FOUND,
  });
}

export function assertScopeUnchanged(before: ProductScope, current: ProductScope): void {
  const sameBranches =
    before.branchIds.length === current.branchIds.length &&
    before.branchIds.every((id) => current.branchIds.includes(id));
  if (before.mode !== current.mode || !sameBranches) {
    throw new AppError(ERROR_CODES.CONFLICT, 'Product sale scope changed', {
      status: HttpStatus.CONFLICT,
    });
  }
}
