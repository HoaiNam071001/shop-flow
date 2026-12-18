import { expect, it } from 'vitest';

import { tf } from './index';

it('when a value contains replacement patterns then it is inserted as typed', () => {
  expect(tf('workspace.titleOne', { branch: "CN $& $'" })).toBe("Chọn khu vực làm việc · CN $& $'");
});

it('when a placeholder has no value then it stays visible', () => {
  expect(tf('error.retryIn', {})).toBe('Tự động thử lại sau {seconds} giây');
});
