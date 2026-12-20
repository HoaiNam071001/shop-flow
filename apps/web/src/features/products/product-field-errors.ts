import type { FieldError } from 'react-hook-form';

import { t, type MessageKey } from '@/i18n';

export function fieldError(
  error: FieldError | undefined,
  fallback: MessageKey,
): string | undefined {
  if (!error) {
    return undefined;
  }
  if (error.type === 'custom' || error.type === 'server') {
    return error.message ?? t(fallback);
  }
  return t(fallback);
}
