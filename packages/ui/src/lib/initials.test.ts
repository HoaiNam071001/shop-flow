import { expect, it } from 'vitest';

import { initials } from './initials';

it('takes the first and last word of Vietnamese names', () => {
  expect(initials('Nguyễn Văn An')).toBe('NA');
  expect(initials('  Cà phê   sữa ')).toBe('CS');
  expect(initials('đá')).toBe('ĐÁ');
  expect(initials('')).toBe('');
});
