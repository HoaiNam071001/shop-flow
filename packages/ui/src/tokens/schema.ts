import { z } from 'zod';

const themedValue = z.union([z.string(), z.record(z.string(), z.string())]);
const tokenList = z.object({
  tokens: z.array(z.object({ name: z.string(), value: themedValue, usage: z.string().optional() })),
});

/** Shape of tokens.json (the design system's source of truth). */
export const tokensFileSchema = z.object({
  color: tokenList.extend({ themes: z.array(z.object({ id: z.string(), name: z.string() })) }),
  type: z.object({
    weights: z.record(z.string(), z.string()),
    families: z.record(z.string(), z.string()),
    groups: z.array(
      z.object({
        family: z.string(),
        styles: z.array(
          z.object({
            name: z.string(),
            fontSize: z.string(),
            lineHeight: z.string(),
            fontWeight: z.number(),
          }),
        ),
      }),
    ),
  }),
  spacing: tokenList,
  radius: tokenList,
  shadow: tokenList,
  size: tokenList,
  motion: tokenList,
  layer: tokenList,
});

export type TokensFile = z.infer<typeof tokensFileSchema>;
