import { z } from 'zod';

const themedValue = z.union([z.string(), z.record(z.string(), z.string())]);
const tokenList = z.object({
  tokens: z.array(z.object({ name: z.string(), value: themedValue, usage: z.string().optional() })),
});

/** Shape of tokens.json (the design system's source of truth). */
export const tokensFileSchema = z.object({
  color: tokenList.extend({ themes: z.array(z.object({ id: z.string(), name: z.string() })) }),
  type: z.object({ families: z.record(z.string(), z.string()) }),
  spacing: tokenList,
  radius: tokenList,
  shadow: tokenList,
  size: tokenList,
});

export type TokensFile = z.infer<typeof tokensFileSchema>;
