import { type Server } from 'node:http';

import { productPageSchema, productSchema, variantSchema, type Product } from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { CASHIER, ORG_B, startCatalog } from './testing/catalog-fixtures';
import { createCoffeeType, createSizeGroup } from './testing/catalog-seed';

const variant = (sku: string, extra: object = {}) => ({ sku, basePrice: 25000, ...extra });

async function setup(server: Server) {
  const type = await createCoffeeType(server);
  const size = await createSizeGroup(server);
  return { type, size };
}

function newProduct(typeId: string, extra: object = {}) {
  return {
    productTypeId: typeId,
    name: 'Cà phê sữa',
    attributes: { grade: 'a' },
    variants: [variant('CF-01')],
    ...extra,
  };
}

async function createProduct(server: Server, body: object, org?: string): Promise<Product> {
  const call = request(server).post('/catalog/products');
  const response = await (org ? call.set('x-test-org', org) : call).send(body);
  expect(response.status).toBe(201);
  return productSchema.parse(response.body);
}

describe('creating products', () => {
  it('when a product is created then it starts as a draft with its variants', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);

    const product = await createProduct(server, newProduct(type.id));

    expect(product).toMatchObject({ status: 'draft', taxRateBps: 0, name: 'Cà phê sữa' });
    expect(product.variants).toHaveLength(1);
    expect(product.variants[0]).toMatchObject({ sku: 'CF-01', basePrice: 25000, isActive: true });
  });

  it.each([
    ['a required attribute is missing', { attributes: {} }],
    ['an attribute is not defined on the type', { attributes: { grade: 'a', colour: 'red' } }],
    ['an enum value is not allowed', { attributes: { grade: 'z' } }],
  ])('when %s then it answers 400 VALIDATION_FAILED', async (_name, extra) => {
    const { server } = await startCatalog();
    const { type } = await setup(server);

    const response = await request(server)
      .post('/catalog/products')
      .send(newProduct(type.id, extra));

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_FAILED' } });
  });

  it("when the product type is unknown or another organization's then it answers 404", async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);

    const response = await request(server)
      .post('/catalog/products')
      .set('x-test-org', ORG_B)
      .send(newProduct(type.id));

    expect(response.status).toBe(404);
  });

  it('when the product type is deactivated then new products are refused with 409', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    await request(server).patch(`/catalog/product-types/${type.id}`).send({ isActive: false });

    const response = await request(server).post('/catalog/products').send(newProduct(type.id));

    expect(response.status).toBe(409);
  });

  it('when the category is not found then it answers 404', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);

    const response = await request(server)
      .post('/catalog/products')
      .send(newProduct(type.id, { categoryId: '0198a000-0000-7000-8000-0000000000aa' }));

    expect(response.status).toBe(404);
  });

  it('when two variants share a sku in the request then it answers 400', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);

    const response = await request(server)
      .post('/catalog/products')
      .send(newProduct(type.id, { variants: [variant('CF-01'), variant('cf-01')] }));

    expect(response.status).toBe(400);
  });

  it('when a sku is already used in the organization then it answers 409', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    await createProduct(server, newProduct(type.id));

    const response = await request(server).post('/catalog/products').send(newProduct(type.id));

    expect(response.status).toBe(409);
  });

  it('when the price is negative or fractional then it answers 400', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);

    for (const basePrice of [-1, 10.5]) {
      const response = await request(server)
        .post('/catalog/products')
        .send(newProduct(type.id, { variants: [variant('X-1', { basePrice })] }));
      expect(response.status).toBe(400);
    }
  });

  it('when a cashier tries to create a product then it answers 403', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);

    const response = await request(server)
      .post('/catalog/products')
      .set('x-test-role', CASHIER)
      .send(newProduct(type.id));

    expect(response.status).toBe(403);
  });
});

describe('products with option groups', () => {
  it('when each variant picks one value per group then the product is created', async () => {
    const { server } = await startCatalog();
    const { type, size } = await setup(server);
    const [small, medium] = size.values;

    const product = await createProduct(
      server,
      newProduct(type.id, {
        optionGroupIds: [size.id],
        variants: [
          variant('CF-S', { optionValues: { [size.id]: small?.id } }),
          variant('CF-M', { optionValues: { [size.id]: medium?.id } }),
        ],
      }),
    );

    expect(product.optionGroupIds).toEqual([size.id]);
    expect(product.variants).toHaveLength(2);
  });

  it.each([
    ['a variant picks nothing', () => ({})],
    ['a variant picks an unknown value', () => ({ any: 'thing' })],
  ])('when %s then it answers 400', async (_name, pick) => {
    const { server } = await startCatalog();
    const { type, size } = await setup(server);

    const response = await request(server)
      .post('/catalog/products')
      .send(
        newProduct(type.id, {
          optionGroupIds: [size.id],
          variants: [variant('CF-S', { optionValues: pick() })],
        }),
      );

    expect(response.status).toBe(400);
  });

  it('when two variants have the same combination then it answers 400', async () => {
    const { server } = await startCatalog();
    const { type, size } = await setup(server);
    const choice = { [size.id]: size.values[0]?.id };

    const response = await request(server)
      .post('/catalog/products')
      .send(
        newProduct(type.id, {
          optionGroupIds: [size.id],
          variants: [
            variant('CF-1', { optionValues: choice }),
            variant('CF-2', { optionValues: choice }),
          ],
        }),
      );

    expect(response.status).toBe(400);
  });

  it('when a deprecated option value is chosen then it answers 400', async () => {
    const { server } = await startCatalog();
    const { type, size } = await setup(server);
    const retired = size.values[0]?.id ?? '';
    await request(server)
      .patch(`/catalog/option-groups/${size.id}/values/${retired}`)
      .send({ deprecated: true });

    const response = await request(server)
      .post('/catalog/products')
      .send(
        newProduct(type.id, {
          optionGroupIds: [size.id],
          variants: [variant('CF-S', { optionValues: { [size.id]: retired } })],
        }),
      );

    expect(response.status).toBe(400);
  });

  it('when the option group belongs to another organization then it answers 404', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    const foreign = await createSizeGroup(server, ORG_B);

    const response = await request(server)
      .post('/catalog/products')
      .send(newProduct(type.id, { optionGroupIds: [foreign.id] }));

    expect(response.status).toBe(404);
  });
});

describe('product lifecycle and variants', () => {
  it('when a draft goes on sale then it becomes active, and back to draft is refused', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    const product = await createProduct(server, newProduct(type.id));

    const live = await request(server)
      .patch(`/catalog/products/${product.id}`)
      .send({ status: 'active' });
    const back = await request(server)
      .patch(`/catalog/products/${product.id}`)
      .send({ status: 'draft' });

    expect(live.status).toBe(200);
    expect(live.body).toMatchObject({ status: 'active' });
    expect(back.status).toBe(409);
  });

  it('when no variant is active then the product cannot go on sale', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    const product = await createProduct(server, newProduct(type.id));
    const variantId = product.variants[0]?.id ?? '';
    await request(server)
      .patch(`/catalog/products/${product.id}/variants/${variantId}`)
      .send({ isActive: false });

    const response = await request(server)
      .patch(`/catalog/products/${product.id}`)
      .send({ status: 'active' });

    expect(response.status).toBe(409);
  });

  it('when attributes are updated then they are checked against the type again', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    const product = await createProduct(server, newProduct(type.id));

    const bad = await request(server)
      .patch(`/catalog/products/${product.id}`)
      .send({ attributes: { grade: 'nope' } });
    const good = await request(server)
      .patch(`/catalog/products/${product.id}`)
      .send({ attributes: { grade: 'b', origin: 'Da Lat' } });

    expect(bad.status).toBe(400);
    expect(good.status).toBe(200);
    expect(good.body).toMatchObject({ attributes: { grade: 'b', origin: 'Da Lat' } });
  });

  it('when a variant is added then its price and barcode are kept', async () => {
    const { server } = await startCatalog();
    const { type, size } = await setup(server);
    const [small, medium] = size.values;
    const product = await createProduct(
      server,
      newProduct(type.id, {
        optionGroupIds: [size.id],
        variants: [variant('CF-S', { optionValues: { [size.id]: small?.id } })],
      }),
    );

    const added = await request(server)
      .post(`/catalog/products/${product.id}/variants`)
      .send(
        variant('CF-M', {
          barcode: '8930000000011',
          basePrice: 30000,
          optionValues: { [size.id]: medium?.id },
        }),
      );

    expect(added.status).toBe(201);
    expect(variantSchema.parse(added.body)).toMatchObject({
      barcode: '8930000000011',
      basePrice: 30000,
    });
  });

  it('when a second variant has no option choices on a product without options then it answers 400', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    const product = await createProduct(server, newProduct(type.id));

    const response = await request(server)
      .post(`/catalog/products/${product.id}/variants`)
      .send(variant('CF-02'));

    expect(response.status).toBe(400);
  });

  it('when the price changes then only that variant changes', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    const product = await createProduct(server, newProduct(type.id));
    const variantId = product.variants[0]?.id ?? '';

    const response = await request(server)
      .patch(`/catalog/products/${product.id}/variants/${variantId}`)
      .send({ basePrice: 27000 });
    const reread = await request(server).get(`/catalog/products/${product.id}`);

    expect(response.status).toBe(200);
    expect(productSchema.parse(reread.body).variants[0]?.basePrice).toBe(27000);
  });

  it('when another organization reads or edits the product then it answers 404', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    const product = await createProduct(server, newProduct(type.id));

    const read = await request(server)
      .get(`/catalog/products/${product.id}`)
      .set('x-test-org', ORG_B);
    const edit = await request(server)
      .patch(`/catalog/products/${product.id}`)
      .set('x-test-org', ORG_B)
      .send({ name: 'Hijacked' });

    expect(read.status).toBe(404);
    expect(edit.status).toBe(404);
  });
});

describe('listing products', () => {
  it('when there are more products than the limit then it pages and filters by status', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    for (const sku of ['P-1', 'P-2', 'P-3']) {
      await createProduct(server, newProduct(type.id, { name: sku, variants: [variant(sku)] }));
    }

    const first = productPageSchema.parse(
      (await request(server).get('/catalog/products?limit=2')).body,
    );
    const second = productPageSchema.parse(
      (await request(server).get(`/catalog/products?limit=2&cursor=${String(first.nextCursor)}`))
        .body,
    );
    const live = productPageSchema.parse(
      (await request(server).get('/catalog/products?status=active')).body,
    );

    expect(first.items).toHaveLength(2);
    expect(second.items).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
    expect(live.items).toEqual([]);
  });

  it('when filtering by a filterable attribute then only matching products are listed', async () => {
    const { server } = await startCatalog();
    const { type } = await setup(server);
    const gradeA = await createProduct(server, newProduct(type.id));
    await createProduct(
      server,
      newProduct(type.id, { attributes: { grade: 'b' }, variants: [variant('CF-02')] }),
    );

    const page = productPageSchema.parse(
      (
        await request(server).get(
          `/catalog/products?productTypeId=${type.id}&attributeKey=grade&attributeValue=a`,
        )
      ).body,
    );

    expect(page.items.map((product) => product.id)).toEqual([gradeA.id]);
  });

  it.each([
    ['the attribute is not filterable', 'attributeKey=origin&attributeValue=VN'],
    ['the value is not one of the enum options', 'attributeKey=grade&attributeValue=z'],
  ])('when %s then the filter answers 400', async (_name, filter) => {
    const { server } = await startCatalog();
    const { type } = await setup(server);

    const response = await request(server).get(
      `/catalog/products?productTypeId=${type.id}&${filter}`,
    );

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_FAILED' } });
  });

  it('when an attribute filter has no product type then it answers 400', async () => {
    const { server } = await startCatalog();

    const response = await request(server).get(
      '/catalog/products?attributeKey=grade&attributeValue=a',
    );

    expect(response.status).toBe(400);
  });

  it('when a cashier lists products then it is allowed', async () => {
    const { server } = await startCatalog();

    const response = await request(server).get('/catalog/products').set('x-test-role', CASHIER);

    expect(response.status).toBe(200);
  });
});
