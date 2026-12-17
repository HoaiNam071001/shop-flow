import { describe, expect, it } from 'vitest';

import { mergedStatus } from './order-bills';

describe('mergedStatus', () => {
  it('when one order is a draft then the other one decides', () => {
    expect(mergedStatus('draft', 'ready')).toBe('ready');
    expect(mergedStatus('served', 'draft')).toBe('served');
    expect(mergedStatus('draft', 'draft')).toBe('draft');
  });

  it('when both were sent then the least advanced status wins', () => {
    expect(mergedStatus('served', 'confirmed')).toBe('confirmed');
    expect(mergedStatus('in_progress', 'ready')).toBe('in_progress');
  });
});
