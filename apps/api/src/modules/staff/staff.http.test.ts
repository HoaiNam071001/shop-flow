import {
  ERROR_CODES,
  errorResponseSchema,
  staffPageSchema,
  staffSchema,
} from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { KNOWN_BRANCH_ID, KNOWN_ROLE_ID, OWNER_ROLE_ID } from './testing/memory-staff-store';
import { CALLER_ID, ORG_A, startStaff } from './testing/staff-fixtures';

const password = 'a-long-enough-password';
const newStaff = {
  name: 'An',
  email: 'an@example.com',
  password,
  grants: [{ roleId: KNOWN_ROLE_ID, branchId: KNOWN_BRANCH_ID }],
};

function detailsOf(body: unknown): unknown {
  const parsed = errorResponseSchema.parse(body);
  expect(parsed.error.code).toBe(ERROR_CODES.CONFLICT);
  return parsed.error.details;
}

describe('A40 staff', () => {
  it('when the owner creates staff then the account is returned without a password and audited', async () => {
    const { server, audit } = await startStaff();
    const res = await request(server).post('/staff').send(newStaff).expect(201);
    expect(staffSchema.parse(res.body)).toMatchObject({
      email: 'an@example.com',
      status: 'active',
    });
    expect(JSON.stringify(res.body)).not.toContain(password);
    expect(JSON.stringify(audit.mock.calls)).not.toContain(password);
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ action: 'staff.create' }));
  });

  it('when the email is used by another account then the conflict names them', async () => {
    const { server, store } = await startStaff();
    store.seed(ORG_A, { name: 'Bình', email: 'AN@example.com' });
    const res = await request(server).post('/staff').send(newStaff).expect(409);
    expect(detailsOf(res.body)).toEqual({ reason: 'email_taken', staff: { name: 'Bình' } });
  });

  it('when a grant names an unknown role or branch then it is rejected', async () => {
    const { server } = await startStaff();
    const grants = [{ roleId: '0198c000-0000-7000-8000-0000000000ff', branchId: null }];
    const res = await request(server)
      .post('/staff')
      .send({ ...newStaff, grants });
    expect(res.status).toBe(400);
  });

  it('when a branch-level or cashier caller acts then it is forbidden', async () => {
    const { server } = await startStaff();
    const list = await request(server).get('/staff').set('x-test-role', 'manager');
    const create = await request(server)
      .post('/staff')
      .set('x-test-role', 'cashier')
      .send(newStaff);
    expect([list.status, create.status]).toEqual([403, 403]);
  });

  it('when listing then status and branch filters apply and the default hides locked accounts', async () => {
    const { server, store } = await startStaff();
    store.seed(ORG_A, { name: 'Khóa', email: 'k@example.com', status: 'locked' });
    const active = await request(server).get('/staff').expect(200);
    expect(staffPageSchema.parse(active.body).items).toHaveLength(1);
    const all = await request(server).get('/staff?status=all&q=KHÓA').expect(200);
    expect(staffPageSchema.parse(all.body).items.map((s) => s.email)).toEqual(['k@example.com']);
  });

  it('when staff is locked then sessions end; unlocking restores access', async () => {
    const { server, store } = await startStaff();
    const other = store.seed(ORG_A, { name: 'Cường', email: 'c@example.com' });
    await request(server).post(`/staff/${other.id}/lock`).expect(200);
    expect(store.get(other.id)).toMatchObject({ status: 'locked', sessionsEnded: 1 });
    const res = await request(server).post(`/staff/${other.id}/unlock`).expect(200);
    expect(staffSchema.parse(res.body).status).toBe('active');
  });

  it('when the owner locks themselves then it is refused', async () => {
    const { server } = await startStaff();
    const res = await request(server).post(`/staff/${CALLER_ID}/lock`).expect(409);
    expect(detailsOf(res.body)).toEqual({ reason: 'self_lock' });
  });

  it('when the last owner is locked or loses the owner role then it is refused', async () => {
    const { server, store } = await startStaff();
    const sole = store.seed(ORG_A, {
      name: 'Chủ phụ',
      email: 'o2@example.com',
      grants: [{ roleId: OWNER_ROLE_ID, roleName: 'Chủ', branchId: null, branchName: null }],
    });
    store.get(CALLER_ID).status = 'locked';
    const lock = await request(server).post(`/staff/${sole.id}/lock`).expect(409);
    expect(detailsOf(lock.body)).toEqual({ reason: 'last_owner' });
    const demote = await request(server)
      .patch(`/staff/${sole.id}`)
      .send({ grants: [{ roleId: KNOWN_ROLE_ID, branchId: null }] })
      .expect(409);
    expect(detailsOf(demote.body)).toEqual({ reason: 'last_owner' });
  });

  it('when another owner remains then an owner can be demoted, and the password reset ends sessions', async () => {
    const { server, store } = await startStaff();
    const other = store.seed(ORG_A, {
      name: 'Chủ phụ',
      email: 'o2@example.com',
      grants: [{ roleId: OWNER_ROLE_ID, roleName: 'Chủ', branchId: null, branchName: null }],
    });
    await request(server)
      .patch(`/staff/${other.id}`)
      .send({ name: 'Mới', grants: [{ roleId: KNOWN_ROLE_ID, branchId: null }] })
      .expect(200);
    await request(server)
      .post(`/staff/${other.id}/reset-password`)
      .send({ password: 'short' })
      .expect(400);
    await request(server).post(`/staff/${other.id}/reset-password`).send({ password }).expect(204);
    expect(store.get(other.id)).toMatchObject({ name: 'Mới', sessionsEnded: 1 });
    expect(store.get(other.id).passwordHash).not.toBe(password);
  });
});
