import { ERROR_CODES } from '@shopflow/contracts';

import { t } from '@/i18n';
import { ApiRequestError } from '@/lib/api-client';

const NOT_FOUND_STATUS = 404;

export function scopeError(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.code === ERROR_CODES.PRODUCT_SCOPE_BRANCH_INVALID) {
      return t('products.scopeInvalidBranch');
    }
    if (error.status === NOT_FOUND_STATUS) {
      return t('products.scopeForbidden');
    }
  }
  return t('saveFailed');
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiRequestError && error.status === NOT_FOUND_STATUS;
}

export function statusError(error: unknown): string {
  if (error instanceof ApiRequestError && error.code === ERROR_CODES.CONFLICT) {
    return t('products.activeVariantRequired');
  }
  return t(isNotFound(error) ? 'products.notFound' : 'saveFailed');
}
