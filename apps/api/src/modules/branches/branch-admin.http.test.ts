import {
  DEFAULT_ORDER_FLOW,
  ERROR_CODES,
  branchDetailPageSchema,
  branchDetailSchema,
  errorResponseSchema,
} from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { BRANCH_OTHER_ORG, BRANCH_Q7, BRANCH_TT, startBranches } from './testing/branch-fixtures';

const hours = Array.from({ length: 7 }, () => ({ opens: '07:00', closes: '22:00' }));
const newBranch = {
  code: 'td',
  name: 'CN Thủ Đức',
  address: '5 Võ Văn Ngân',
  timezone: 'Asia/Ho_Chi_Minh',
  businessDayCutoff: '04:00',
  pricesIncludeTax: false,
  openingHours: hours,
};

function conflictOf(body: unknown): unknown {
  const parsed = errorResponseSchema.parse(body);
  expect(parsed.error.code).toBe(ERROR_CODES.CONFLICT);
  return parsed.error.details;
}

describe('A50 branches: list and create', () => {
  it('when the owner lists then every branch of the organization is shown, filtered by status', async () => {
    const { server, store } = await startBranches();
    store.patch(BRANCH_Q7, { isActive: false });
    const active = await request(server).get('/branches/manage').expect(200);
    expect(branchDetailPageSchema.parse(active.body).items.map((b) => b.code)).toEqual(['TT']);
    const all = await request(server).get('/branches/manage?status=all&q=quận').expect(200);
    expect(branchDetailPageSchema.parse(all.body).items.map((b) => b.code)).toEqual(['Q7']);
  });

  it('when a branch manager lists then only their branch is shown; a cashier is refused', async () => {
    const { server } = await startBranches();
    const page = await request(server)
      .get('/branches/manage')
      .set('x-test-role', 'manager')
      .expect(200);
    expect(branchDetailPageSchema.parse(page.body).items.map((b) => b.id)).toEqual([BRANCH_TT]);
    await request(server).get('/branches/manage').set('x-test-role', 'cashier').expect(403);
  });

  it('when the owner adds a branch then the code is upper-cased and the change is audited', async () => {
    const { server, audit } = await startBranches();
    const created = await request(server).post('/branches').send(newBranch).expect(201);
    expect(created.body).toMatchObject({ orderFlow: DEFAULT_ORDER_FLOW, shiftsEnabled: true });
    expect(branchDetailSchema.parse(created.body)).toMatchObject({
      code: 'TD',
      openingHours: hours,
      isActive: true,
    });
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ action: 'branch.create' }));
  });

  it('creates a branch with a custom order flow and shift management disabled', async () => {
    const { server } = await startBranches();
    const orderFlow = { optionalSteps: [] };
    const created = await request(server)
      .post('/branches')
      .send({ ...newBranch, orderFlow, shiftsEnabled: false })
      .expect(201);
    expect(created.body).toMatchObject({ orderFlow, shiftsEnabled: false });
  });

  it('when the code is taken then the conflict names the branch that uses it', async () => {
    const { server } = await startBranches();
    const taken = await request(server)
      .post('/branches')
      .send({ ...newBranch, code: 'Q7' })
      .expect(409);
    expect(conflictOf(taken.body)).toEqual({
      reason: 'code_taken',
      branch: { code: 'Q7', name: 'CN Quận 7' },
    });
  });

  it('when a branch manager adds a branch then it is forbidden', async () => {
    const { server, store } = await startBranches();
    const refused = await request(server)
      .post('/branches')
      .set('x-test-role', 'manager')
      .send(newBranch);
    expect(refused.status).toBe(403);
    expect(store.rows).toHaveLength(3);
  });
});

describe('A50 branches: edit and life cycle', () => {
  it('saves and audits disabling shift management', async () => {
    const { server, audit } = await startBranches();
    const path = `/branches/${BRANCH_TT}`;
    const updated = await request(server).patch(path).send({ shiftsEnabled: false }).expect(200);
    expect(updated.body).toMatchObject({ shiftsEnabled: false });
    expect(audit.mock.lastCall?.[0]).toMatchObject({
      action: 'branch.update',
      branchId: BRANCH_TT,
      before: { shiftsEnabled: true },
      after: { shiftsEnabled: false },
    });

    await request(server).patch(path).send({ name: 'Mới' }).expect(200);
    const listed = await request(server).get('/branches/manage').expect(200);
    const { items } = branchDetailPageSchema.parse(listed.body);
    expect(items.map(({ id, shiftsEnabled }) => ({ id, shiftsEnabled }))).toEqual([
      { id: BRANCH_Q7, shiftsEnabled: true },
      { id: BRANCH_TT, shiftsEnabled: false },
    ]);
  });

  it('validates, saves and audits order flow changes within the manager branch', async () => {
    const { server, audit } = await startBranches();
    const path = `/branches/${BRANCH_TT}`;
    const orderFlow = { optionalSteps: ['served'] };
    const invalid = await request(server)
      .patch(path)
      .set('x-test-role', 'manager')
      .send({ orderFlow: { optionalSteps: ['in_progress'] } })
      .expect(400);
    expect(errorResponseSchema.parse(invalid.body).error).toMatchObject({
      code: ERROR_CODES.VALIDATION_FAILED,
      details: [expect.objectContaining({ path: 'orderFlow.optionalSteps' })],
    });
    expect(audit).not.toHaveBeenCalled();

    const updated = await request(server)
      .patch(path)
      .set('x-test-role', 'manager')
      .send({ orderFlow })
      .expect(200);
    expect(updated.body).toMatchObject({ orderFlow });
    expect(audit.mock.lastCall?.[0]).toMatchObject({
      action: 'branch.update',
      branchId: BRANCH_TT,
      before: { orderFlow: DEFAULT_ORDER_FLOW },
      after: { orderFlow },
    });

    await request(server).patch(path).send({ name: 'Mới' }).expect(200);
    const listed = await request(server).get('/branches/manage').expect(200);
    expect(branchDetailPageSchema.parse(listed.body).items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: BRANCH_TT, orderFlow }),
        expect.objectContaining({ id: BRANCH_Q7, orderFlow: DEFAULT_ORDER_FLOW }),
      ]),
    );
  });

  it('when a manager edits their branch then it saves; another branch is not found', async () => {
    const { server } = await startBranches();
    const edited = await request(server)
      .patch(`/branches/${BRANCH_TT}`)
      .set('x-test-role', 'manager')
      .send({ pricesIncludeTax: false, businessDayCutoff: '05:00' })
      .expect(200);
    expect(branchDetailSchema.parse(edited.body)).toMatchObject({
      pricesIncludeTax: false,
      businessDayCutoff: '05:00',
    });
    await request(server)
      .patch(`/branches/${BRANCH_Q7}`)
      .set('x-test-role', 'manager')
      .send({ name: 'X' })
      .expect(404);
    await request(server).patch(`/branches/${BRANCH_OTHER_ORG}`).send({ name: 'X' }).expect(404);
  });

  it('when the branch has orders then its code cannot change', async () => {
    const { server, store } = await startBranches();
    store.patch(BRANCH_TT, { codeLocked: true });
    const locked = await request(server)
      .patch(`/branches/${BRANCH_TT}`)
      .send({ code: 'T1' })
      .expect(409);
    expect(conflictOf(locked.body)).toEqual({ reason: 'code_locked' });
    await request(server)
      .patch(`/branches/${BRANCH_TT}`)
      .send({ code: 'TT', name: 'Mới' })
      .expect(200);
  });

  it('when the branch has open orders then it cannot stop; once closed it stops and restarts', async () => {
    const { server, store, audit } = await startBranches();
    store.patch(BRANCH_Q7, { openOrders: 3 });
    const busy = await request(server).post(`/branches/${BRANCH_Q7}/deactivate`).expect(409);
    expect(conflictOf(busy.body)).toEqual({ reason: 'open_orders', openOrders: 3 });

    store.patch(BRANCH_Q7, { openOrders: 0 });
    const stopped = await request(server).post(`/branches/${BRANCH_Q7}/deactivate`).expect(200);
    expect(branchDetailSchema.parse(stopped.body).isActive).toBe(false);
    const restarted = await request(server).post(`/branches/${BRANCH_Q7}/activate`).expect(200);
    expect(branchDetailSchema.parse(restarted.body).isActive).toBe(true);
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ action: 'branch.deactivate' }));
  });

  it('when only one branch is active then it cannot stop; a manager cannot stop any branch', async () => {
    const { server, store } = await startBranches();
    await request(server)
      .post(`/branches/${BRANCH_TT}/deactivate`)
      .set('x-test-role', 'manager')
      .expect(403);
    store.patch(BRANCH_Q7, { isActive: false });
    const last = await request(server).post(`/branches/${BRANCH_TT}/deactivate`).expect(409);
    expect(conflictOf(last.body)).toEqual({ reason: 'last_active' });
  });
});
