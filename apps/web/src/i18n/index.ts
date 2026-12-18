import { type MessageKey, vi } from './vi';

export type { MessageKey } from './vi';

export function t(key: MessageKey): string {
  return vi[key];
}

/**
 * The message with each `{name}` filled from `values`. A function replacement, so values that
 * contain `$&` or `$'` are inserted as typed. Unknown placeholders stay visible.
 */
export function tf(key: MessageKey, values: Record<string, string | number>): string {
  return vi[key].replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = values[name];
    return value === undefined ? placeholder : String(value);
  });
}
