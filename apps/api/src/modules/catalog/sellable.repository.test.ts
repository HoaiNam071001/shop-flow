import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';

import { PrismaService } from '@/prisma/prisma.service';

import { MODIFIER_GROUP_STORE } from './catalog.constants';
import { PriceStore } from './prices.types';
import { SellableRepository } from './sellable.repository';
import { nextTestId } from './testing/test-ids';

it('treats a variant filtered out by its product sale scope as missing', async () => {
  const [organizationId, branchId, variantId] = [nextTestId(), nextTestId(), nextTestId()];
  const findFirst = vi.fn().mockResolvedValue(null);
  const candidates = vi.fn();
  const findMany = vi.fn();
  const module = await Test.createTestingModule({
    providers: [
      SellableRepository,
      { provide: PrismaService, useValue: { productVariant: { findFirst } } },
      { provide: PriceStore, useValue: { candidates } },
      { provide: MODIFIER_GROUP_STORE, useValue: { findMany } },
    ],
  }).compile();

  try {
    const lookup = module.get(SellableRepository);
    expect(await lookup.find(organizationId, branchId, variantId)).toBeNull();
    const link = { organizationId, branchId };
    expect(findFirst).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: {
          id: variantId,
          organizationId,
          isActive: true,
          product: {
            organizationId,
            organization: { branches: { some: { id: branchId } } },
            status: 'active',
            OR: [
              { scopeMode: 'all' },
              { scopeMode: 'only', branchScopes: { some: link } },
              { scopeMode: 'except', branchScopes: { none: link } },
            ],
          },
        },
      }),
    );
    expect(candidates).not.toHaveBeenCalled();
    expect(findMany).not.toHaveBeenCalled();
  } finally {
    await module.close();
  }
});
