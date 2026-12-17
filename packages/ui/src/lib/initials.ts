/** First letters of the first and last words; a single word gives its first two letters. */
export function initials(name: string): string {
  const parts = name.normalize().trim().split(/\s+/).filter(Boolean);
  const [first = ''] = parts;
  const last = parts.at(-1) ?? '';
  const letters = parts.length > 1 ? first.charAt(0) + last.charAt(0) : first.slice(0, 2);
  return letters.toLocaleUpperCase('vi-VN');
}
