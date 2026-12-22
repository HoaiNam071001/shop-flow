import { Server } from 'node:http';

import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { NEEDS_PREP_BEHAVIOR, PERMISSIONS } from '@shopflow/contracts';
import { type Request } from 'express';
import { assert } from 'vitest';

import { HttpExceptionFilter } from '@/common/errors/http-exception.filter';
import { AuditModule } from '@/modules/audit';
import { type AuthContext } from '@/modules/auth';
import { PermissionsGuard } from '@/modules/auth/permissions.guard';
import { KitchenSetupRepository } from '@/modules/kitchen/kitchen-setup.repository';
import { KitchenSetupService } from '@/modules/kitchen/kitchen-setup.service';
import { PrintersController } from '@/modules/kitchen/printers.controller';
import { StationsController } from '@/modules/kitchen/stations.controller';
import { PrismaService } from '@/prisma/prisma.service';

export type KitchenSeed = {
  actorId: string;
  organizationId: string;
  branchId: string;
  otherBranchId: string;
  /** Active product types: `drink` and `food` need preparation, `retail` does not. */
  types: { drink: string; food: string; retail: string };
  categories: { coffee: string; dessert: string };
};

export type KitchenDbFixture = {
  server: Server;
  prisma: PrismaService;
  seed: () => Promise<KitchenSeed>;
  close: () => Promise<void>;
};

/** `x-fixture-role: manager` may edit the setup; any other role only reads it. */
function guard(actors: Map<string, KitchenSeed>): new () => CanActivate {
  @Injectable()
  class FixtureAuthGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      const request = context.switchToHttp().getRequest<Request & { auth?: AuthContext }>();
      const actor = actors.get(request.header('x-fixture-actor') ?? '');
      if (!actor) {
        return false;
      }
      const permissions =
        request.header('x-fixture-role') === 'manager'
          ? [PERMISSIONS.MENU_VIEW, PERMISSIONS.BRANCH_MANAGE]
          : [PERMISSIONS.MENU_VIEW];
      request.auth = {
        userId: actor.actorId,
        organizationId: actor.organizationId,
        email: 'kitchen@example.test',
        displayName: 'Kitchen test',
        grants: [{ roleKey: 'fixture', branchId: actor.branchId, permissions }],
      };
      return true;
    }
  }
  return FixtureAuthGuard;
}

async function seedTypes(
  prisma: PrismaService,
  organizationId: string,
): Promise<KitchenSeed['types']> {
  const create = async (key: string, needsPrep: boolean): Promise<string> =>
    (
      await prisma.productType.create({
        data: { organizationId, key, name: key, behaviors: { [NEEDS_PREP_BEHAVIOR]: needsPrep } },
      })
    ).id;
  return {
    drink: await create('drink', true),
    food: await create('food', true),
    retail: await create('retail', false),
  };
}

async function seedDb(prisma: PrismaService): Promise<KitchenSeed> {
  const { id: organizationId } = await prisma.organization.create({
    data: { name: 'Kitchen test' },
  });
  const branch = await prisma.branch.create({
    data: { organizationId, name: 'Kitchen', code: 'KIT' },
  });
  const other = await prisma.branch.create({
    data: { organizationId, name: 'Other', code: 'OTH' },
  });
  const actor = await prisma.user.create({
    data: {
      organizationId,
      email: `kitchen-${organizationId}@example.test`,
      displayName: 'Fixture',
      passwordHash: 'fixture',
    },
  });
  const category = async (name: string): Promise<string> =>
    (await prisma.category.create({ data: { organizationId, name } })).id;
  return {
    organizationId,
    branchId: branch.id,
    otherBranchId: other.id,
    actorId: actor.id,
    types: await seedTypes(prisma, organizationId),
    categories: { coffee: await category('Cà phê'), dessert: await category('Tráng miệng') },
  };
}

function isServer(value: unknown): value is Server {
  return value instanceof Server;
}

export async function startKitchenDb(url: string): Promise<KitchenDbFixture> {
  const actors = new Map<string, KitchenSeed>();
  const prisma = new PrismaService({ datasourceUrl: url });
  const module = await Test.createTestingModule({
    imports: [AuditModule],
    controllers: [StationsController, PrintersController],
    providers: [
      KitchenSetupRepository,
      KitchenSetupService,
      { provide: PrismaService, useValue: prisma },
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
