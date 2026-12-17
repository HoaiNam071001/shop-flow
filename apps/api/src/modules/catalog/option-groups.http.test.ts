import { optionGroupPageSchema, optionGroupSchema, optionValueSchema } from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { CASHIER, ORG_B, startCatalog } from './testing/catalog-fixtures';
import { createSizeGroup } from './testing/catalog-seed';

describe('option groups', () => {
  it('when a group is created then its values keep their order', async () => {
    const { server } = await startCatalog();

    const response = await request(server)
      .post('/catalog/option-groups')
      .send({
        key: 'size',
        name: 'Cỡ',
        values: [
          { key: 's', label: 'S' },
          { key: 'l', label: 'L' },
        ],
      });

    expect(response.status).toBe(201);
    const group = optionGroupSchema.parse(response.body);
    expect(group.values.map((value) => value.key)).toEqual(['s', 'l']);
    expect(group.values.every((value) => !value.deprecated)).toBe(true);
  });

  it('when the key repeats in the organization then it answers 409, in another one it is fine', async () => {
    const { server } = await startCatalog();
    await createSizeGroup(server);

    const again = await request(server)
      .post('/catalog/option-groups')
      .send({ key: 'size', name: 'x', values: [{ key: 'a', label: 'A' }] });
    const other = await createSizeGroup(server, ORG_B);

    expect(again.status).toBe(409);
    expect(other.id).toBeDefined();
  });

  it('when a value is added then it is appended and a repeated key answers 409', async () => {
    const { server } = await startCatalog();
    const group = await createSizeGroup(server);

    const added = await request(server)
      .post(`/catalog/option-groups/${group.id}/values`)
      .send({ key: 'l', label: 'L' });
    const again = await request(server)
      .post(`/catalog/option-groups/${group.id}/values`)
      .send({ key: 'l', label: 'L2' });

    expect(added.status).toBe(201);
    expect(optionValueSchema.parse(added.body)).toMatchObject({ key: 'l', sort: 2 });
    expect(again.status).toBe(409);
  });

  it('when a value is deprecated then it stays in the group', async () => {
    const { server } = await startCatalog();
    const group = await createSizeGroup(server);
    const valueId = group.values[0]?.id ?? '';

    const response = await request(server)
      .patch(`/catalog/option-groups/${group.id}/values/${valueId}`)
      .send({ deprecated: true });
    const list = await request(server).get('/catalog/option-groups');

    expect(response.status).toBe(200);
    const [first] = optionGroupPageSchema.parse(list.body).items;
    expect(first?.values).toHaveLength(2);
    expect(first?.values[0]?.deprecated).toBe(true);
  });

  it('when another organization touches the group then it answers 404', async () => {
    const { server } = await startCatalog();
    const group = await createSizeGroup(server);

    const add = await request(server)
      .post(`/catalog/option-groups/${group.id}/values`)
      .set('x-test-org', ORG_B)
      .send({ key: 'xl', label: 'XL' });
    const rename = await request(server)
      .patch(`/catalog/option-groups/${group.id}`)
      .set('x-test-org', ORG_B)
      .send({ name: 'Hijacked' });

    expect(add.status).toBe(404);
    expect(rename.status).toBe(404);
  });

  it('when a cashier reads groups then it is allowed, but creating one is not', async () => {
    const { server } = await startCatalog();

    const read = await request(server).get('/catalog/option-groups').set('x-test-role', CASHIER);
    const write = await request(server)
      .post('/catalog/option-groups')
      .set('x-test-role', CASHIER)
      .send({ key: 'x', name: 'x', values: [{ key: 'a', label: 'A' }] });

    expect(read.status).toBe(200);
    expect(write.status).toBe(403);
  });
});
