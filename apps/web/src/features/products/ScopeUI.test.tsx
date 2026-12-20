import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { expect, it } from 'vitest';

import { ScopeUI } from './ScopeUI';
import { ALL_SCOPE } from './product-lookups';
import { branches } from './products-test-support';

const SEARCH_EXAMPLES = 5;
function Harness(): ReactNode {
  const [scope, setScope] = useState(ALL_SCOPE);
  const examples = Array.from({ length: SEARCH_EXAMPLES }, (_, index) => ({
    ...branches[0],
    id: crypto.randomUUID(),
    name: `Chi nhánh ${String(index)}`,
    code: String(index),
    timezone: 'Asia/Ho_Chi_Minh',
    pricesIncludeTax: true,
    address: 'Đồng Nai',
  }));
  return <ScopeUI value={scope} branches={[...branches, ...examples]} onChange={setScope} />;
}
it('summarizes all, only and except and finds a branch by address', async () => {
  render(<Harness />);
  const user = userEvent.setup();
  expect(screen.getByRole('status')).toHaveTextContent('7/7');
  await user.click(screen.getByRole('radio', { name: /Chỉ một số/ }));
  expect(screen.getByRole('status')).toHaveTextContent('Chọn ít nhất một chi nhánh được bán.');
  await user.type(screen.getByRole('searchbox'), 'le loi');
  expect(screen.queryByRole('checkbox', { name: 'Quận 7' })).toBeNull();
  const branch = screen.getByRole('checkbox', { name: 'Trung tâm' });
  expect(branch).toHaveAccessibleDescription('Lê Lợi');
  await user.click(branch);
  expect(screen.getByRole('status')).toHaveTextContent('1/7');
  await user.click(screen.getByRole('radio', { name: /Toàn bộ, trừ/ }));
  expect(screen.getByRole('status')).toHaveTextContent('6/7');
  expect(screen.getByText('Không bán', { exact: true })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Bỏ chọn' }));
  expect(screen.getByRole('status')).toHaveTextContent('Chọn ít nhất một chi nhánh muốn loại trừ.');
});
