import { describe, expect, it } from 'vitest';

import { splitOrderSchema } from './pos-bills';

const itemId = '0198c000-0000-7000-8000-000000000001';

describe('splitOrderSchema', () => {
  it('when a line is listed twice then the split is refused', () => {
    const result = splitOrderSchema.safeParse({
      version: 1,
      items: [
        { itemId, quantity: 1 },
        { itemId, quantity: 1 },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('when no line moves then the split is refused', () => {
    expect(splitOrderSchema.safeParse({ version: 1, items: [] }).success).toBe(false);
  });
});
