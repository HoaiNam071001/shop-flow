import { type MessageKey, vi } from './vi';

export type { MessageKey } from './vi';

export function t(key: MessageKey): string {
  return vi[key];
}
