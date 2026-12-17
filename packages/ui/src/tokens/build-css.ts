import { type TokensFile } from './schema';

type Token = TokensFile['spacing']['tokens'][number];

const HEADER = '/* Generated from src/tokens/tokens.json by `pnpm tokens:build`. Do not edit. */';

function valueFor(token: Token, theme: string, fallbackTheme: string): string | undefined {
  if (typeof token.value === 'string') {
    return theme === fallbackTheme ? token.value : undefined;
  }
  return token.value[theme];
}

function declarations(tokens: readonly Token[], theme: string, fallbackTheme: string): string[] {
  return tokens.flatMap((token) => {
    const value = valueFor(token, theme, fallbackTheme);
    return value === undefined ? [] : [`  --${token.name}: ${value};`];
  });
}

function plain(tokens: readonly Token[]): string[] {
  return tokens.flatMap((token) =>
    typeof token.value === 'string' ? [`  --${token.name}: ${token.value};`] : [],
  );
}

/** Builds the CSS custom properties: one block per theme, plus theme-independent scales. */
export function buildTokensCss(file: TokensFile): string {
  const themes = file.color.themes.map((theme) => theme.id);
  const [first = 'light'] = themes;
  const themed = [...file.color.tokens, ...file.shadow.tokens];
  const blocks = themes.map((theme) => {
    const selector =
      theme === first ? `:root,\n[data-theme='${theme}']` : `[data-theme='${theme}']`;
    const scheme = `  color-scheme: ${theme === 'dark' ? 'dark' : 'light'};`;
    return `${selector} {\n${scheme}\n${declarations(themed, theme, first).join('\n')}\n}`;
  });
  const families = Object.entries(file.type.families).map(
    ([key, stack]) => `  --font-${key}: ${stack};`,
  );
  const scales = [
    ...Object.entries(file.type.weights).map(([name, weight]) => `  --weight-${name}: ${weight};`),
    ...file.type.groups.flatMap(({ family, styles }) =>
      styles.map(
        ({ name, fontSize, lineHeight, fontWeight }) =>
          `  --type-${name}: ${String(fontWeight)} ${fontSize}/${lineHeight} var(--font-${family});`,
      ),
    ),
    ...plain(file.spacing.tokens),
    ...plain(file.radius.tokens),
    ...plain(file.size.tokens),
    ...plain(file.motion.tokens),
    ...plain(file.layer.tokens),
  ];
  return `${HEADER}\n${blocks.join('\n\n')}\n\n:root {\n${[...families, ...scales].join('\n')}\n}\n`;
}
