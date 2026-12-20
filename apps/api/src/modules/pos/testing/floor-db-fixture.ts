import { Server } from 'node:http';

import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PERMISSIONS } from '@shopflow/contracts';
import { type Request } from 'express';
import { assert } from 'vitest';

import { HttpExceptionFilter } from '@/common/errors/http-exception.filter';
import { AuditModule } from '@/modules/audit';
import { type AuthContext } from '@/modules/auth';
import { PermissionsGuard } from '@/modules/auth/permissions.guard';
import { FloorPlanController } from '@/modules/pos/floor-plan.controller';
import { FloorPlanRepository } from '@/modules/pos/floor-plan.repository';
import { FloorPlanService } from '@/modules/pos/floor-plan.service';
import { TableQrController } from '@/modules/pos/table-qr.controller';
import { TableQrRepository } from '@/modules/pos/table-qr.repository';
import { TableQrService } from '@/modules/pos/table-qr.service';
import { TableQrStore } from '@/modules/pos/table-qr.types';
import { TablesController } from '@/modules/pos/tables.controller';
import { TablesRepository } from '@/modules/pos/tables.repository';
import { TablesService } from '@/modules/pos/tables.service';
import { TableStore } from '@/modules/pos/tables.types';
import { PrismaService } from '@/prisma/prisma.service';

export type FloorDbFixture = {
  server: Server;
  prisma: PrismaService;
  seed: () => Promise<FloorDbSeed>;
  close: () => Promise<void>;
};
type FloorDbSeed = {
  actorId: string;
  organizationId: string;
  branchId: string;
  otherBranchId: string;
};

function guard(actors: Map<string, FloorDbSeed>): new () => CanActivate {
  @Injectable()
  class FixtureAuthGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      const request = context.switchToHttp().getRequest<Request & { auth?: AuthContext }>();
      const actor = actors.get(request.header('x-fixture-actor') ?? '');
      if (!actor) {
        return false;
      }
      const role = request.header('x-fixture-role');
      const permissions =
        role === 'manager'
          ? [PERMISSIONS.TABLE_VIEW, PERMISSIONS.BRANCH_MANAGE]
          : [PERMISSIONS.TABLE_VIEW];
      request.auth = {
        userId: actor.actorId,
        organizationId: actor.organizationId,
        email: 'floor@example.test',
        displayName: 'Floor test',
        grants: [{ roleKey: 'fixture', branchId: actor.branchId, permissions }],
      };
      return true;
    }
  }
  return FixtureAuthGuard;
}

async function seedDb(prisma: PrismaService): Promise<FloorDbSeed> {
  const organization = await prisma.organization.create({ data: { name: 'Floor test' } });
  const organizationId = organization.id;
  const branch = await prisma.branch.create({
    data: { organizationId, name: 'Floor test', code: 'FLOOR' },
  });
  const other = await prisma.branch.create({
    data: { organizationId, name: 'Other branch', code: 'OTHER' },
  });
  const actor = await prisma.user.create({
    data: {
      organizationId,
      email: `floor-${organizationId}@example.test`,
      displayName: 'Fixture',
      passwordHash: 'fixture',
    },
  });
  return { organizationId, branchId: branch.id, otherBranchId: other.id, actorId: actor.id };
}

function isServer(value: unknown): value is Server {
  return value instanceof Server;
}

export async function startFloorDb(url: string): Promise<FloorDbFixture> {
  const actors = new Map<string, FloorDbSeed>();
  const prisma = new PrismaService({ datasourceUrl: url });
  const module = await Test.createTestingModule({
    imports: [AuditModule],
    controllers: [FloorPlanController, TablesController, TableQrController],
    providers: [
      FloorPlanRepository,
      FloorPlanService,
      TablesService,
      TableQrService,
      { provide: TableQrStore, useClass: TableQrRepository },
      { provide: PrismaService, useValue: prisma },
      { provide: TableStore, useClass: TablesRepository },
      { provide: APP_GUARD, useClass: guard(actors) },
      { provide: APP_GUARD, useClass: PermissionsGuard },
    ],
  })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .compile();
  const app = module.createNestApplication();
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  const server: unknown = app.getHttpServer();
  assert(isServer(server));
  return {
    server,
    prisma,
    close: () => app.close(),
    seed: async () => {
      const seed = await seedDb(prisma);
      actors.set(seed.actorId, seed);
      return seed;
    },
  };
}
