import { EventEmitter } from 'node:events';

import { PERMISSIONS } from '@shopflow/contracts';
import { type Request, type Response } from 'express';
import { describe, expect, it } from 'vitest';

import { type AuthContext } from '@/modules/auth';

import { LocalEventBus } from './event-bus';
import { RealtimeStreams } from './realtime-streams.service';
import { RealtimeBranches } from './realtime.types';

const ORG = '0198a000-0000-7000-8000-000000000001';
const HN = '0198b000-0000-7000-8000-000000000001';
const SG = '0198b000-0000-7000-8000-000000000002';
const ORDER = '0198f000-0000-7000-8000-000000000009';

class KnownBranches extends RealtimeBranches {
  exists(organizationId: string, branchId: string): Promise<boolean> {
    return Promise.resolve(organizationId === ORG && [HN, SG].includes(branchId));
  }
}

function caller(branchId: string | null, organizationId = ORG): AuthContext {
  return {
    userId: 'u',
    organizationId,
    email: 'kitchen@example.com',
    displayName: 'kitchen',
    grants: [{ roleKey: 'kitchen', branchId, permissions: [PERMISSIONS.KITCHEN_VIEW] }],
  };
}

/** The slice of express' Response the stream uses, recording what was written. */
function fakeStream(): { request: Request; response: Response; written: string[] } {
  const written: string[] = [];
  const stub = {
    status: () => stub,
    set: () => stub,
    flushHeaders: () => undefined,
    write: (chunk: string) => written.push(chunk) > 0,
    end: () => written.push('<end>'),
  };
  // Test doubles of express objects: only the members used above are ever called.
  const request = new EventEmitter() as unknown as Request;
  return { request, response: stub as unknown as Response, written };
}

describe('realtime streams', () => {
  it('when an order of the branch changes then the stream gets the event, others not', () => {
    const bus = new LocalEventBus();
    const streams = new RealtimeStreams(bus, new KnownBranches());
    const { request, response, written } = fakeStream();
    streams.stream(HN, request, response);

    bus.publish({ type: 'order.changed', branchId: SG, orderId: ORDER });
    bus.publish({ type: 'order.changed', branchId: HN, orderId: ORDER });

    const events = written.filter((chunk) => chunk.startsWith('event:'));
    expect(events).toEqual([
      `event: order.changed\ndata: {"type":"order.changed","branchId":"${HN}","orderId":"${ORDER}"}\n\n`,
    ]);
  });

  it('when the client goes away then it gets nothing more', () => {
    const bus = new LocalEventBus();
    const streams = new RealtimeStreams(bus, new KnownBranches());
    const { request, response, written } = fakeStream();
    streams.stream(HN, request, response);

    request.emit('close');
    bus.publish({ type: 'order.changed', branchId: HN, orderId: ORDER });
    streams.beforeApplicationShutdown();

    expect(written.some((chunk) => chunk.startsWith('event:') || chunk === '<end>')).toBe(false);
  });

  it('when the app shuts down then open streams are ended', () => {
    const streams = new RealtimeStreams(new LocalEventBus(), new KnownBranches());
    const { request, response, written } = fakeStream();
    streams.stream(HN, request, response);

    streams.beforeApplicationShutdown();

    expect(written.at(-1)).toBe('<end>');
  });

  it.each([
    ['works at another branch', caller(SG)],
    ['belongs to another organization', caller(null, '0198a000-0000-7000-8000-000000000002')],
  ])('when the caller %s then the branch is not found', async (_case, auth) => {
    const streams = new RealtimeStreams(new LocalEventBus(), new KnownBranches());
    await expect(streams.assertListener(auth, HN)).rejects.toMatchObject({ status: 404 });
  });

  it('when the caller works at the branch then listening is allowed', async () => {
    const streams = new RealtimeStreams(new LocalEventBus(), new KnownBranches());
    await expect(streams.assertListener(caller(HN), HN)).resolves.toBeUndefined();
  });
});
