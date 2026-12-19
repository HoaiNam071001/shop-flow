import { ERROR_CODES, errorResponseSchema, rolePageSchema, roleSchema } from '@shopflow/contracts';
import request from 'supertest';
import { assert, describe, expect, it } from 'vitest';

import { ORG_A, startRoles } from './testing/roles-fixtures';

function firstId(rows: readonly { id: string }[]): string {
  const [first] = rows;
  assert(first);
  return first.id;
}

function reasonOf(body: unknown): unknown {
  const parsed = errorResponseSchema.parse(body);
  expect(parsed.error.code).toBe(ERROR_CODES.CONFLICT);
  return parsed.error.details;
}

describe('A41 roles', () => {
  it('when staff admin lists then they see roles with inherited keys, but cannot write', async () => {
    const { server } = await startRoles();
    const res = await request(server).get('/roles').set('x-test-role', 'staffAdmin').expect(200);
    const [cashier] = rolePageSchema.parse(res.body).items;
    expect(cashier).toMatchObject({ key: 'cashier', isSystem: true, inherits: ['waiter'] });
    await request(server)
      .post('/roles')
      .set('x-test-role', 'staffAdmin')
      .send({ name: 'Kho' })
      .expect(403);
  });

  it('when the caller has neither permission, or only a branch grant, then listing is refused', async () => {
    const { server } = await startRoles();
    const cashier = await request(server).get('/roles').set('x-test-role', 'cashier');
    const branchOwner = await request(server).get('/roles').set('x-test-role', 'branchOwner');
    expect([cashier.status, branchOwner.status]).toEqual([403, 403]);
  });

  it('when a role is created from a copy then it starts with those permissions and is audited', async () => {
    const { server, store, audit } = await startRoles();
    const source = firstId(store.rows);
    const res = await request(server)
      .post('/roles')
      .send({ name: 'Thu ngân ca tối', copyFromRoleId: source })
      .expect(201);
    expect(roleSchema.parse(res.body)).toMatchObject({
      isSystem: false,
      permissions: ['menu.view', 'payment.take'],
      inherits: [],
    });
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ action: 'role.create' }));
  });

  it('when the name is taken ignoring case and diacritics then it is a conflict', async () => {
    const { server } = await startRoles();
    const res = await request(server).post('/roles').send({ name: 'THU NGAN' }).expect(409);
    expect(reasonOf(res.body)).toEqual({ reason: 'name_taken' });
  });

  it('when a default role is renamed or deleted then it is refused, but its permissions can change', async () => {
    const { server, store } = await startRoles();
    const id = firstId(store.rows);
    const rename = await request(server).patch(`/roles/${id}`).send({ name: 'Khác' }).expect(409);
    expect(reasonOf(rename.body)).toEqual({ reason: 'system_role' });
    const removal = await request(server).delete(`/roles/${id}`);
    expect(removal.status).toBe(409);
    const edit = await request(server)
      .patch(`/roles/${id}`)
      .send({ permissions: ['menu.view', 'payment.refund'] })
      .expect(200);
    expect(roleSchema.parse(edit.body).permissions).toEqual(['menu.view', 'payment.refund']);
  });

  it('when the owner role loses staff or role management then it is refused', async () => {
    const { server, store } = await startRoles();
    const owner = store.seed(ORG_A, { key: 'owner', name: 'Chủ / Admin', isSystem: true });
    const res = await request(server)
      .patch(`/roles/${owner.id}`)
      .send({ permissions: ['user.manage'] })
      .expect(409);
    expect(reasonOf(res.body)).toEqual({ reason: 'owner_locked' });
    const ok = await request(server)
      .patch(`/roles/${owner.id}`)
      .send({ permissions: ['user.manage', 'role.manage'] });
    expect(ok.status).toBe(200);
  });

  it('when a custom role is renamed and given permissions then they are saved', async () => {
    const { server } = await startRoles();
    const created = await request(server).post('/roles').send({ name: 'Kho' }).expect(201);
    const id = roleSchema.parse(created.body).id;
    const res = await request(server)
      .patch(`/roles/${id}`)
      .send({ name: 'Thủ kho', permissions: ['inventory.view'] })
      .expect(200);
    expect(roleSchema.parse(res.body)).toMatchObject({
      name: 'Thủ kho',
      permissions: ['inventory.view'],
    });
  });

  it('when a custom role is still in use then delete is blocked with the count; unused it is removed', async () => {
    const { server, store } = await startRoles();
    const used = store.seed('0198a000-0000-7000-8000-000000000001', {
      key: 'custom_a',
      name: 'Dùng',
      userCount: 3,
    });
    const blocked = await request(server).delete(`/roles/${used.id}`).expect(409);
    expect(reasonOf(blocked.body)).toEqual({ reason: 'in_use', userCount: 3 });
    const free = store.seed('0198a000-0000-7000-8000-000000000001', {
      key: 'custom_b',
      name: 'Rảnh',
    });
    const removed = await request(server).delete(`/roles/${free.id}`);
    expect(removed.status).toBe(204);
  });
});
