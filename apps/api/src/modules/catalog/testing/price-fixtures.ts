import type { Server } from 'node:http';

import { HttpStatus } from '@nestjs/common';
import { categorySchema, productSchema, type Variant } from '@shopflow/contracts';
import request from 'supertest';
import { assert } from 'vitest';

import { createCoffeeType, createSizeGroup } from './catalog-seed';

export async function seedPriceVariant(
  server: Server,
): Promise<{ variant: Variant; categoryId: string }> {
  const api = request(server);
  const type = await createCoffeeType(server);
  const size = await createSizeGroup(server);
  const value = size.values[0];
  assert(value);
  const category = await api
    .post('/catalog/categories')
    .send({ name: 'Đồ uống' })
    .expect(HttpStatus.CREATED);
  const categoryId = categorySchema.parse(category.body).id;
  const product = await api
    .post('/catalog/products')
    .send({
      name: 'Cà phê',
      categoryId,
      attributes: { grade: 'a' },
      productTypeId: type.id,
      optionGroupIds: [size.id],
      variants: [{ sku: 'CF-S', basePrice: 25000, optionValues: { [size.id]: value.id } }],
    })
    .expect(HttpStatus.CREATED);
  const [variant] = productSchema.parse(product.body).variants;
  assert(variant);
  return { variant, categoryId };
}
