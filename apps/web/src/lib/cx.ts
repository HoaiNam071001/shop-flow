/** Joins class names, skipping the ones that are off or missing (CSS module keys can be absent). */
export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter((name): name is string => typeof name === 'string' && name !== '').join(' ');
}
