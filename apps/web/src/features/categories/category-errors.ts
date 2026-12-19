import { CATEGORY_MAX_COUNT, CATEGORY_MAX_DEPTH, ERROR_CODES } from '@shopflow/contracts';

import { t, tf } from '@/i18n';
import { ApiRequestError } from '@/lib/api-client';

import type { MoveError } from './category-tree';

export function saveError(error: Error): string {
  const code = error instanceof ApiRequestError ? error.code : undefined;
  if (code === ERROR_CODES.CATEGORY_DEPTH_EXCEEDED) {
    return tf('categories.saveDepth', { depth: CATEGORY_MAX_DEPTH });
  }
  if (code === ERROR_CODES.CATEGORY_LIMIT_REACHED) {
    return tf('categories.limit', { count: CATEGORY_MAX_COUNT });
  }
  if (code === ERROR_CODES.CATEGORY_CYCLE) {
    return t('categories.saveCycle');
  }
  return t(
    code === ERROR_CODES.CATEGORY_DUPLICATE_NAME ? 'categories.duplicate' : 'categories.saveFailed',
  );
}

export function moveError(error: MoveError): string {
  return error === 'cycle'
    ? t('categories.moveCycle')
    : tf('categories.moveDepth', { depth: CATEGORY_MAX_DEPTH });
}

export function moveRequestError(error: Error): string {
  if (error instanceof ApiRequestError) {
    if (error.code === ERROR_CODES.CATEGORY_CYCLE) {
      return moveError('cycle');
    }
    if (error.code === ERROR_CODES.CATEGORY_DEPTH_EXCEEDED) {
      return moveError('depth');
    }
  }
  return t('categories.moveFailed');
}
