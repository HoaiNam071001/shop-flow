import type { Prisma } from '@prisma/client';
import type { Product, UpdateProductOptions } from '@shopflow/contracts';

import { productInclude, toProduct } from './products.mapper';

export async function lockProduct(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<Product | null> {
  const [locked] = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM products
    WHERE organization_id = ${organizationId}::uuid AND id = ${id}::uuid
    FOR UPDATE`;
  return locked
    ? toProduct(
        await tx.product.findUniqueOrThrow({
          where: { organizationId, id },
          include: productInclude(organizationId),
        }),
      )
    : null;
}

export async function replaceProductOptions(
  tx: Prisma.TransactionClient,
  organizationId: string,
  productId: string,
  input: UpdateProductOptions,
): Promise<void> {
  await tx.productOptionLink.deleteMany({ where: { productId } });
  if (input.optionGroupIds.length > 0) {
    await tx.productOptionLink.createMany({
      data: input.optionGroupIds.map((optionGroupId, sort) => ({ productId, optionGroupId, sort })),
    });
  }
  for (const { id, optionValues } of input.variants) {
    await tx.productVariant.update({
      where: { organizationId, productId, id },
      data: { optionValues },
    });
  }
}
