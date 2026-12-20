import {
  ERROR_CODES,
  TABLE_QR_TOKEN_LENGTH,
  errorResponseSchema,
  tableQrIssuedSchema,
  tableQrPageSchema,
  tableSchema,
} from '@shopflow/contracts';
import request from 'supertest';
import { expect, it } from 'vitest';

import { startPos } from './testing/pos-fixtures';
import { BRANCH_HN, BRANCH_OTHER_ORG, BRANCH_SG } from './testing/pos-world';

const path = (branchId: string, tail: string): string => `/branches/${branchId}/${tail}`;

async function addTable(server: Parameters<typeof request>[0], code: string): Promise<string> {
  const res = await request(server)
    .post(path(BRANCH_HN, 'tables'))
    .set('x-test-role', 'manager')
    .send({ code, zone: 'Tầng 1' })
    .expect(201);
  return tableSchema.parse(res.body).id;
}

it('lists tables with their QR state and the branch switch', async () => {
  const { server } = await startPos();
  const id = await addTable(server, 'T1');
  const res = await request(server)
    .get(path(BRANCH_HN, 'table-qr'))
    .set('x-test-role', 'manager')
    .expect(200);
  expect(tableQrPageSchema.parse(res.body)).toEqual({
    enabled: false,
    items: [{ id, code: 'T1', zone: 'Tầng 1', token: null }],
    nextCursor: null,
  });
});

it('pages the list and rejects a page size over 100', async () => {
  const { server } = await startPos();
  await addTable(server, 'T1');
  await addTable(server, 'T2');
  const first = tableQrPageSchema.parse(
    (
      await request(server)
        .get(`${path(BRANCH_HN, 'table-qr')}?limit=1`)
        .expect(200)
    ).body,
  );
  expect(first.items).toHaveLength(1);
  const second = tableQrPageSchema.parse(
    (
      await request(server)
        .get(`${path(BRANCH_HN, 'table-qr')}?limit=1&cursor=${first.nextCursor ?? ''}`)
        .expect(200)
    ).body,
  );
  expect(second.items[0]?.id).not.toBe(first.items[0]?.id);
  await request(server)
    .get(`${path(BRANCH_HN, 'table-qr')}?limit=101`)
    .expect(400);
});

it('issues an unguessable token and replaces it on the next issue', async () => {
  const { server, audit } = await startPos();
  const id = await addTable(server, 'T1');
  const url = path(BRANCH_HN, `tables/${id}/qr`);
  const first = tableQrIssuedSchema.parse(
    (await request(server).post(url).set('x-test-role', 'manager').expect(201)).body,
  );
  expect(first.token).toHaveLength(TABLE_QR_TOKEN_LENGTH);
  const second = tableQrIssuedSchema.parse((await request(server).post(url).expect(201)).body);
  expect(second.token).not.toBe(first.token);
  const list = tableQrPageSchema.parse(
    (await request(server).get(path(BRANCH_HN, 'table-qr')).expect(200)).body,
  );
  expect(list.items[0]?.token).toBe(second.token);
  expect(audit).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(audit.mock.calls)).not.toContain(second.token);
});

it('switches QR ordering on and off', async () => {
  const { server, audit } = await startPos();
  const url = path(BRANCH_HN, 'table-qr/settings');
  await request(server).put(url).send({ enabled: true }).expect(200, { enabled: true });
  const on = tableQrPageSchema.parse(
    (await request(server).get(path(BRANCH_HN, 'table-qr')).expect(200)).body,
  );
  expect(on.enabled).toBe(true);
  await request(server).put(url).send({ enabled: 'yes' }).expect(400);
  await request(server).put(url).send({ enabled: false, extra: 1 }).expect(400);
  expect(audit).toHaveBeenCalledTimes(1);
});

it('keeps QR to branch managers inside their own branch and organization', async () => {
  const { server } = await startPos();
  const id = await addTable(server, 'T1');
  await request(server).get(path(BRANCH_HN, 'table-qr')).set('x-test-role', 'waiter').expect(403);
  await request(server)
    .post(path(BRANCH_HN, `tables/${id}/qr`))
    .set('x-test-role', 'waiter')
    .expect(403);
  await request(server).get(path(BRANCH_SG, 'table-qr')).set('x-test-role', 'manager').expect(404);
  await request(server).get(path(BRANCH_OTHER_ORG, 'table-qr')).expect(404);
  const missing = await request(server)
    .post(path(BRANCH_SG, `tables/${id}/qr`))
    .expect(404);
  expect(errorResponseSchema.parse(missing.body).error.code).toBe(ERROR_CODES.NOT_FOUND);
  await request(server)
    .post(path(BRANCH_HN, 'tables/0198f000-0000-7000-8000-0000000000aa/qr'))
    .expect(404);
});
