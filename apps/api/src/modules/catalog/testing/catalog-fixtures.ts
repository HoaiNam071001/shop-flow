import { Server } from 'node:http';

import {
  HttpStatus,
  Injectable,
  type CanActivate,
  type ExecutionContext,
  type INestApplication,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PERMISSIONS, type PermissionKey } from '@shopflow/contracts';
import { type Request } from 'express';
import { assert, afterEach } from 'vitest';

import { HttpExceptionFilter } from '@/common/errors/http-exception.filter';
import { PermissionsGuard } from '@/modules/auth/permissions.guard';
import {
  CATALOG_STORE,
  MODIFIER_GROUP_STORE,
  OPTION_GROUP_STORE,
  PRODUCT_STORE,
} from '@/modules/catalog/catalog.constants';
import { CatalogController } from '@/modules/catalog/catalog.controller';
import { CategoriesService } from '@/modules/catalog/categories.service';
import { ModifierGroupsController } from '@/modules/catalog/modifier-groups.controller';
import { ModifierGroupsService } from '@/modules/catalog/modifier-groups.service';
import { OptionGroupsController } from '@/modules/catalog/option-groups.controller';
import { OptionGroupsService } from '@/modules/catalog/option-groups.service';
import { PricesController } from '@/modules/catalog/prices.controller';
import { PricesService } from '@/modules/catalog/prices.service';
import { PriceStore } from '@/modules/catalog/prices.types';
import { ProductTypesService } from '@/modules/catalog/product-types.service';
import { ProductsController } from '@/modules/catalog/products.controller';
import { ProductsService } from '@/modules/catalog/products.service';

import { MemoryCatalogStore } from './memory-catalog-store';
import { MemoryModifierGroupStore } from './memory-modifier-group-store';
import { MemoryOptionGroupStore } from './memory-option-group-store';
import { MemoryPriceStore, TEST_BRANCH } from './memory-price-store';
import { MemoryProductStore, type TestBranch } from './memory-product-store';
import { nextTestId } from './test-ids';

export const ORG_A = '0198a000-0000-7000-8000-000000000001';
export const ORG_B = '0198a000-0000-7000-8000-000000000002';
export const ADMIN = 'admin';
export const CASHIER = 'cashier';
export const BRANCH_MANAGER = 'branch-manager';
export const OTHER_BRANCH = nextTestId();
export const FOREIGN_BRANCH = nextTestId();
export const CLOSED_BRANCH = nextTestId();

const ROLES: Record<string, PermissionKey[]> = {
  [ADMIN]: [PERMISSIONS.CATALOG_MANAGE, PERMISSIONS.MENU_VIEW],
  [CASHIER]: [PERMISSIONS.MENU_VIEW],
  [BRANCH_MANAGER]: [PERMISSIONS.CATALOG_MANAGE, PERMISSIONS.MENU_VIEW],
};

/**
 * Stands in for the real JWT guard: the caller is named by two test headers. Authorization still
 * runs through the real PermissionsGuard, which is what these tests are about.
 */
@Injectable()
class HeaderAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { auth?: unknown }>();
    const role = String(request.headers['x-test-role'] ?? ADMIN);
    request.auth = {
      userId: `user-${role}`,
      organizationId: String(request.headers['x-test-org'] ?? ORG_A),
      email: `${role}@example.com`,
      displayName: role,
      grants: [
        {
          roleKey: role,
          branchId: role === BRANCH_MANAGER ? TEST_BRANCH : null,
          permissions: ROLES[role] ?? [],
        },
      ],
    };
    return true;
  }
}

function isHttpServer(value: unknown): value is Server {
  return value instanceof Server;
}

let app: INestApplication | undefined;

export async function startCatalog(): Promise<{ server: Server; branches: TestBranch[] }> {
  const catalog = new MemoryCatalogStore();
  const branches = [
    { id: TEST_BRANCH, organizationId: ORG_A, isActive: true },
    { id: OTHER_BRANCH, organizationId: ORG_A, isActive: true },
    { id: CLOSED_BRANCH, organizationId: ORG_A, isActive: false },
    { id: FOREIGN_BRANCH, organizationId: ORG_B, isActive: true },
  ];
  const options = new MemoryOptionGroupStore();
  const products = new MemoryProductStore(catalog, branches);
  catalog.setProductCounter((org, id) => products.countInCategory(org, id));
  const moduleRef = await Test.createTestingModule({
    controllers: [
      CatalogController,
      ModifierGroupsController,
      OptionGroupsController,
      ProductsController,
      PricesController,
    ],
    providers: [
      PricesService,
      { provide: PriceStore, useValue: new MemoryPriceStore(products, options) },
      { provide: CATALOG_STORE, useValue: catalog },
      { provide: MODIFIER_GROUP_STORE, useValue: new MemoryModifierGroupStore() },
      { provide: OPTION_GROUP_STORE, useValue: options },
      { provide: PRODUCT_STORE, useValue: products },
      ProductTypesService,
      CategoriesService,
      ModifierGroupsService,
      OptionGroupsService,
      ProductsService,
      { provide: APP_GUARD, useClass: HeaderAuthGuard },
      { provide: APP_GUARD, useClass: PermissionsGuard },
    ],
  }).compile();
  app = moduleRef.createNestApplication();
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  const server: unknown = app.getHttpServer();
  assert(isHttpServer(server));
  return { server, branches };
}

afterEach(async () => {
  await app?.close();
  app = undefined;
});

export const OK = HttpStatus.OK;
