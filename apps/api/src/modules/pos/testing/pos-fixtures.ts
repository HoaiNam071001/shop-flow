import { Server } from 'node:http';

import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  type INestApplication,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PERMISSIONS, type PermissionKey } from '@shopflow/contracts';
import { type Request } from 'express';
import { afterEach, assert, vi } from 'vitest';

import { HttpExceptionFilter } from '@/common/errors/http-exception.filter';
import { AuditService } from '@/modules/audit';
import { type Grant } from '@/modules/auth';
import { PermissionsGuard } from '@/modules/auth/permissions.guard';
import { SellableLookup } from '@/modules/catalog';
import { StationRouter } from '@/modules/kitchen';
import { KitchenController } from '@/modules/pos/kitchen.controller';
import { KitchenService } from '@/modules/pos/kitchen.service';
import { OrderAccess } from '@/modules/pos/order-access';
import { OrderActionsController } from '@/modules/pos/order-actions.controller';
import { OrderBillsController } from '@/modules/pos/order-bills.controller';
import { OrderBillsService } from '@/modules/pos/order-bills.service';
import { OrderFlowService } from '@/modules/pos/order-flow.service';
import { OrderItemsService } from '@/modules/pos/order-items.service';
import { OrdersController } from '@/modules/pos/orders.controller';
import { OrdersService } from '@/modules/pos/orders.service';
import { OrderStore } from '@/modules/pos/orders.types';
import { TablesController } from '@/modules/pos/tables.controller';
import { TablesService } from '@/modules/pos/tables.service';
import { TableStore } from '@/modules/pos/tables.types';
import { EventBus, LocalEventBus } from '@/modules/realtime';

import { FakeSellable } from './fake-sellable';
import { MemoryOrderStore } from './memory-order-store';
import { MemoryTableStore } from './memory-table-store';
import { BRANCH_HN, ORG_A, PosWorld } from './pos-world';

const WAITER: PermissionKey[] = [
  PERMISSIONS.MENU_VIEW,
  PERMISSIONS.TABLE_VIEW,
  PERMISSIONS.ORDER_CREATE,
  PERMISSIONS.ORDER_EDIT,
  PERMISSIONS.ORDER_SEND,
];

/** Test roles. Every role but the owner works in BRANCH_HN only. */
export const ROLES = {
  owner: { branchId: null, permissions: Object.values(PERMISSIONS) },
  manager: {
    branchId: BRANCH_HN,
    permissions: [
      ...WAITER,
      PERMISSIONS.ORDER_VOID,
      PERMISSIONS.BRANCH_MANAGE,
      PERMISSIONS.KITCHEN_UPDATE,
    ],
  },
  waiter: { branchId: BRANCH_HN, permissions: WAITER },
  kitchen: {
    branchId: BRANCH_HN,
    permissions: [PERMISSIONS.KITCHEN_VIEW, PERMISSIONS.KITCHEN_UPDATE],
  },
} satisfies Record<string, { branchId: string | null; permissions: PermissionKey[] }>;
export type TestRole = keyof typeof ROLES;

function isRole(value: string): value is TestRole {
  return Object.hasOwn(ROLES, value);
}

/** The caller is named by test headers (`x-test-role`, `x-test-org`); permissions run for real. */
@Injectable()
class HeaderAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { auth?: unknown }>();
    const header = String(request.headers['x-test-role'] ?? 'owner');
    const role = isRole(header) ? header : 'owner';
    const grant: Grant = { roleKey: role, ...ROLES[role] };
    request.auth = {
      userId: '0198f000-0000-7000-8000-000000000001',
      organizationId: String(request.headers['x-test-org'] ?? ORG_A),
      email: `${role}@example.com`,
      displayName: role,
      grants: [grant],
    };
    return true;
  }
}

function isHttpServer(value: unknown): value is Server {
  return value instanceof Server;
}

let app: INestApplication | undefined;

/** Routes each variant to the station a test set, else to none. */
export class FakeStationRouter extends StationRouter {
  readonly stations = new Map<string, string>();

  route(
    _org: string,
    _branchId: string,
    variantIds: readonly string[],
  ): Promise<Map<string, string | null>> {
    return Promise.resolve(new Map(variantIds.map((id) => [id, this.stations.get(id) ?? null])));
  }
}

export type PosApp = {
  server: Server;
  world: PosWorld;
  audit: ReturnType<typeof vi.fn>;
  router: FakeStationRouter;
  bus: LocalEventBus;
};

export async function startPos(): Promise<PosApp> {
  const world = new PosWorld();
  const router = new FakeStationRouter();
  const bus = new LocalEventBus();
  const orders = new MemoryOrderStore(world);
  const audit = vi.fn(() => Promise.resolve());
  const moduleRef = await Test.createTestingModule({
    controllers: [
      TablesController,
      OrdersController,
      OrderActionsController,
      OrderBillsController,
      KitchenController,
    ],
    providers: [
      { provide: OrderStore, useValue: orders },
      { provide: TableStore, useValue: new MemoryTableStore(world, orders) },
      { provide: SellableLookup, useValue: new FakeSellable(world) },
      { provide: AuditService, useValue: { record: audit } },
      { provide: StationRouter, useValue: router },
      { provide: EventBus, useValue: bus },
      OrderAccess,
      OrdersService,
      OrderItemsService,
      OrderFlowService,
      OrderBillsService,
      TablesService,
      KitchenService,
      { provide: APP_GUARD, useClass: HeaderAuthGuard },
      { provide: APP_GUARD, useClass: PermissionsGuard },
    ],
  }).compile();
  app = moduleRef.createNestApplication();
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  const server: unknown = app.getHttpServer();
  assert(isHttpServer(server));
  return { server, world, audit, router, bus };
}

afterEach(async () => {
  await app?.close();
  app = undefined;
});
