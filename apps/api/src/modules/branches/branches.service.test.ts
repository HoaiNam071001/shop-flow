import { DEFAULT_ORDER_FLOW } from '@shopflow/contracts';
import { describe, expect, it, vi } from 'vitest';

import { type AuthContext } from '@/modules/auth';

import { BranchesService } from './branches.service';
import { BranchStore, type BranchFilter } from './branches.types';

const ORG = '0198a000-0000-7000-8000-000000000001';
const HN = '0198b000-0000-7000-8000-000000000001';
const branch = (code: string) => ({
  id: HN,
  code,
  name: code,
  timezone: 'Asia/Ho_Chi_Minh',
  pricesIncludeTax: true,
  orderFlow: DEFAULT_ORDER_FLOW,
  shiftsEnabled: false,
});

function setup(branchId: string | null) {
  const list = vi.fn((filter: BranchFilter) =>
    Promise.resolve([branch('A'), branch('B')].slice(0, filter.take)),
  );
  class FakeStore extends BranchStore {
    list = list;
  }
  const service = new BranchesService(new FakeStore());
  const auth: AuthContext = {
    userId: 'u',
    organizationId: ORG,
    email: 'a@example.com',
    displayName: 'A',
    grants: [{ roleKey: 'r', branchId, permissions: [] }],
  };
  return { service, auth, list };
}

describe('BranchesService.list', () => {
  it('when the grant is organization-wide then every branch is listed', async () => {
    const { service, auth, list } = setup(null);
    const page = await service.list(auth, { limit: 1 });
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({ organizationId: ORG, branchIds: null }),
    );
    expect(page).toEqual({ items: [branch('A')], nextCursor: 'A' });
  });

  it('when grants name branches then only those are listed', async () => {
    const { service, auth, list } = setup(HN);
    await service.list(auth, { limit: 10, cursor: 'A' });
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ branchIds: [HN], afterCode: 'A' }));
  });
});
