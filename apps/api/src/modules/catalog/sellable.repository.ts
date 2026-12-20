import { Inject, Injectable } from '@nestjs/common';
import { resolvePrice } from '@shopflow/contracts';

import { PrismaService } from '@/prisma/prisma.service';

import { MODIFIER_GROUP_STORE } from './catalog.constants';
import { type ModifierGroupStore } from './modifier-groups.types';
import { PriceStore } from './prices.types';
import { soldAtBranchWhere } from './product-scope.filter';
import { type SellableItem, SellableLookup } from './sellable.types';

@Injectable()
export class SellableRepository extends SellableLookup {
  constructor(
    private readonly prisma: PrismaService,
    private readonly prices: PriceStore,
    @Inject(MODIFIER_GROUP_STORE) private readonly modifierGroups: ModifierGroupStore,
  ) {
    super();
  }

  async find(
    organizationId: string,
    branchId: string,
    variantId: string,
  ): Promise<SellableItem | null> {
    const variant = await this.prisma.productVariant.findFirst({
      where: {
        id: variantId,
        organizationId,
        isActive: true,
        product: {
          organizationId,
          organization: { branches: { some: { id: branchId } } },
          ...soldAtBranchWhere(organizationId, branchId),
        },
      },
      include: {
        product: {
          select: {
            name: true,
            taxRateBps: true,
            modifierLinks: { orderBy: { sort: 'asc' }, select: { modifierGroupId: true } },
          },
        },
      },
    });
    if (!variant) {
      return null;
    }
    const groupIds = variant.product.modifierLinks.map((link) => link.modifierGroupId);
    const [labels, groups, candidates] = await Promise.all([
      this.optionLabels(variant.optionValues),
      this.modifierGroups.findMany(organizationId, groupIds),
      this.prices.candidates(organizationId, variantId, branchId),
    ]);
    const price = resolvePrice(variant.basePrice, candidates, branchId, new Date());
    return {
      variantId,
      sku: variant.sku,
      name: labels.length ? `${variant.product.name} (${labels.join(', ')})` : variant.product.name,
      unitPrice: price.price,
      taxRateBps: variant.product.taxRateBps,
      modifierGroups: groupIds.flatMap((id) => groups.filter((group) => group.id === id)),
    };
  }

  /** Labels of the variant's option values, in option-group order. */
  private async optionLabels(optionValues: unknown): Promise<string[]> {
    const ids =
      optionValues !== null && typeof optionValues === 'object'
        ? Object.values(optionValues).filter((value): value is string => typeof value === 'string')
        : [];
    if (!ids.length) {
      return [];
    }
    const values = await this.prisma.optionValue.findMany({
      where: { id: { in: ids } },
      orderBy: [{ optionGroup: { sort: 'asc' } }, { sort: 'asc' }],
      select: { label: true },
    });
    return values.map((value) => value.label);
  }
}
