// @vitest-environment node
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { buildTokensCss } from './build-css';
import { tokensFileSchema } from './schema';

const file = tokensFileSchema.parse(
  JSON.parse(readFileSync(new URL('./tokens.json', import.meta.url), 'utf8')),
);

describe('design tokens', () => {
  it('keeps the committed tokens.css in sync with tokens.json', () => {
    const committed = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
    expect(committed).toBe(buildTokensCss(file));
  });

  it('defines every color for both light and dark themes', () => {
    const missing = file.color.tokens.filter(
      (token) => typeof token.value === 'string' || !token.value.light || !token.value.dark,
    );
    expect(missing.map((token) => token.name)).toEqual([]);
  });

  it('emits a dark theme block', () => {
    expect(buildTokensCss(file)).toContain("[data-theme='dark'] {");
  });
});
